import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { getEnvConfig } from "./env.ts";
import { calculateProgressPercent } from "./format.ts";

export type ContributionStatus = "created" | "captured" | "failed";
export type ContributionSource = "razorpay" | "offline";

export interface PublicSupporter {
  id: number;
  receiptNo: string;
  displayName: string;
  amountPaise: number;
  message: string;
  paymentMethod: string;
  source: ContributionSource;
  capturedAt: string;
}

export interface ProgressUpdate {
  id: number;
  title: string;
  body: string;
  milestoneAmountPaise: number | null;
  createdAt: string;
}

export interface CampaignSummary {
  targetPaise: number;
  collectedPaise: number;
  remainingPaise: number;
  percent: number;
  supporterCount: number;
  recentSupporters: PublicSupporter[];
  updates: ProgressUpdate[];
}

export interface ContributionRecord {
  id: number;
  receiptNo: string;
  razorpayOrderId: string | null;
  razorpayPaymentId: string | null;
  amountPaise: number;
  currency: string;
  donorName: string;
  donorEmail: string;
  donorPhone: string;
  message: string;
  isAnonymous: boolean;
  paymentMethod: string;
  source: ContributionSource;
  status: ContributionStatus;
  createdAt: string;
  capturedAt: string | null;
}

interface WebhookEventRecord {
  eventId: string;
  eventType: string;
  payloadJson: string;
  processedAt: string;
}

interface StoreData {
  nextContributionId: number;
  nextUpdateId: number;
  targetAmountPaise: number;
  contributions: ContributionRecord[];
  updates: ProgressUpdate[];
  webhookEvents: WebhookEventRecord[];
}

const memoryStoreCache = new Map<string, StoreData>();
const REDIS_STATE_KEY = "shbh:campaign:state:v1";

function getRedisRestConfig(): { url: string; token: string } | null {
  const url =
    process.env.KV_REST_API_URL?.trim() ||
    process.env.UPSTASH_REDIS_REST_URL?.trim() ||
    "";
  const token =
    process.env.KV_REST_API_TOKEN?.trim() ||
    process.env.UPSTASH_REDIS_REST_TOKEN?.trim() ||
    "";
  if (!url || !token) return null;
  return { url: url.replace(/\/+$/, ""), token };
}

function createInitialStore(targetPaise: number): StoreData {
  const now = new Date().toISOString();
  return {
    nextContributionId: 1,
    nextUpdateId: 2,
    targetAmountPaise: targetPaise,
    contributions: [],
    updates: [
      {
        id: 1,
        title: "Campaign Launched",
        body: "Thank you for visiting and supporting this journey toward closing the bank loan. Every contribution and good wish brings us closer to a fresh start.",
        milestoneAmountPaise: 0,
        createdAt: now,
      },
    ],
    webhookEvents: [],
  };
}

function resolveStoreFilePath(customPath?: string): string {
  if (customPath) return customPath;
  const envPath = process.env.DATABASE_PATH?.trim();
  if (envPath && !envPath.endsWith(".db")) {
    return path.isAbsolute(envPath)
      ? envPath
      : path.resolve(process.cwd(), envPath);
  }
  if (process.env.VERCEL === "1" || process.env.AWS_LAMBDA_FUNCTION_NAME) {
    return "/tmp/shbh-campaign.json";
  }
  return path.resolve(process.cwd(), "data", "campaign.json");
}

async function readStore(customPath?: string): Promise<StoreData> {
  const env = getEnvConfig();

  if (!customPath) {
    const redis = getRedisRestConfig();
    if (redis) {
      try {
        const res = await fetch(
          `${redis.url}/get/${encodeURIComponent(REDIS_STATE_KEY)}`,
          {
            headers: { Authorization: `Bearer ${redis.token}` },
            cache: "no-store",
          }
        );
        if (res.ok) {
          const data = (await res.json()) as { result?: string | null };
          if (data.result) {
            return JSON.parse(data.result) as StoreData;
          }
          const initial = createInitialStore(env.targetPaise);
          await writeStore(initial);
          return initial;
        }
      } catch (err) {
        console.warn("Redis read failed, falling back to local/tmp store:", err);
      }
    }
  }

  const filePath = resolveStoreFilePath(customPath);
  const cached = memoryStoreCache.get(filePath);
  if (cached) return cached;

  try {
    if (fs.existsSync(filePath)) {
      const raw = fs.readFileSync(filePath, "utf8");
      const parsed = JSON.parse(raw) as StoreData;
      memoryStoreCache.set(filePath, parsed);
      return parsed;
    }
  } catch (err) {
    console.warn("Store file read failed, initializing fresh store:", err);
  }

  const initial = createInitialStore(env.targetPaise);
  await writeStore(initial, customPath);
  return initial;
}

async function writeStore(store: StoreData, customPath?: string): Promise<void> {
  if (!customPath) {
    const redis = getRedisRestConfig();
    if (redis) {
      try {
        await fetch(`${redis.url}/set/${encodeURIComponent(REDIS_STATE_KEY)}`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${redis.token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(JSON.stringify(store)),
        });
        return;
      } catch (err) {
        console.warn("Redis write failed, falling back to local/tmp store:", err);
      }
    }
  }

  const filePath = resolveStoreFilePath(customPath);
  memoryStoreCache.set(filePath, store);

  try {
    if (filePath !== ":memory:") {
      fs.mkdirSync(path.dirname(filePath), { recursive: true });
      fs.writeFileSync(filePath, JSON.stringify(store, null, 2), "utf8");
    }
  } catch (err) {
    console.warn("Store file write failed (using in-memory state):", err);
  }
}

export async function closeDbForTests(customPath: string): Promise<void> {
  memoryStoreCache.delete(resolveStoreFilePath(customPath));
}

function generateReceiptNo(): string {
  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `SHBH-${year}-${suffix}`;
}

export async function createPendingContribution(
  input: {
    razorpayOrderId: string;
    amountPaise: number;
    currency?: string;
    donorName?: string;
    donorEmail?: string;
    donorPhone?: string;
    message?: string;
    isAnonymous?: boolean;
  },
  customPath?: string
): Promise<ContributionRecord> {
  const store = await readStore(customPath);
  const now = new Date().toISOString();
  const record: ContributionRecord = {
    id: store.nextContributionId++,
    receiptNo: generateReceiptNo(),
    razorpayOrderId: input.razorpayOrderId,
    razorpayPaymentId: null,
    amountPaise: input.amountPaise,
    currency: input.currency ?? "INR",
    donorName: (input.donorName ?? "").trim(),
    donorEmail: (input.donorEmail ?? "").trim(),
    donorPhone: (input.donorPhone ?? "").trim(),
    message: (input.message ?? "").trim(),
    isAnonymous: Boolean(input.isAnonymous),
    paymentMethod: "",
    source: "razorpay",
    status: "created",
    createdAt: now,
    capturedAt: null,
  };

  store.contributions.push(record);
  await writeStore(store, customPath);
  return { ...record };
}

export async function markContributionCaptured(
  input: {
    razorpayOrderId: string;
    razorpayPaymentId: string;
    paymentMethod?: string;
    amountPaise?: number;
  },
  customPath?: string
): Promise<{ contribution: ContributionRecord | null; alreadyCaptured: boolean }> {
  const store = await readStore(customPath);
  const now = new Date().toISOString();

  const existing = store.contributions.find(
    (c) =>
      (input.razorpayOrderId && c.razorpayOrderId === input.razorpayOrderId) ||
      (input.razorpayPaymentId &&
        c.razorpayPaymentId === input.razorpayPaymentId)
  );

  if (!existing) {
    return { contribution: null, alreadyCaptured: false };
  }

  if (existing.status === "captured") {
    return { contribution: { ...existing }, alreadyCaptured: true };
  }

  existing.status = "captured";
  if (input.razorpayPaymentId) {
    existing.razorpayPaymentId = input.razorpayPaymentId;
  }
  existing.paymentMethod =
    input.paymentMethod?.trim() || existing.paymentMethod || "razorpay";
  existing.capturedAt = now;

  await writeStore(store, customPath);
  return { contribution: { ...existing }, alreadyCaptured: false };
}

export async function markContributionFailed(
  razorpayOrderId: string,
  razorpayPaymentId?: string,
  customPath?: string
): Promise<void> {
  const store = await readStore(customPath);
  const existing = store.contributions.find(
    (c) => c.razorpayOrderId === razorpayOrderId && c.status === "created"
  );
  if (!existing) return;

  existing.status = "failed";
  if (razorpayPaymentId) {
    existing.razorpayPaymentId = razorpayPaymentId;
  }
  await writeStore(store, customPath);
}

export async function recordWebhookEventOnce(
  eventId: string,
  eventType: string,
  payloadJson: string,
  customPath?: string
): Promise<boolean> {
  const store = await readStore(customPath);
  const exists = store.webhookEvents.some((e) => e.eventId === eventId);
  if (exists) return false;

  store.webhookEvents.push({
    eventId,
    eventType,
    payloadJson,
    processedAt: new Date().toISOString(),
  });
  await writeStore(store, customPath);
  return true;
}

export async function recordOfflineContribution(
  input: {
    amountPaise: number;
    donorName: string;
    message?: string;
    paymentMethod?: string;
    isAnonymous?: boolean;
  },
  customPath?: string
): Promise<ContributionRecord> {
  const store = await readStore(customPath);
  const now = new Date().toISOString();
  const record: ContributionRecord = {
    id: store.nextContributionId++,
    receiptNo: generateReceiptNo(),
    razorpayOrderId: null,
    razorpayPaymentId: null,
    amountPaise: input.amountPaise,
    currency: "INR",
    donorName: input.donorName.trim(),
    donorEmail: "",
    donorPhone: "",
    message: (input.message ?? "").trim(),
    isAnonymous: Boolean(input.isAnonymous),
    paymentMethod: (input.paymentMethod ?? "Direct Bank / UPI").trim(),
    source: "offline",
    status: "captured",
    createdAt: now,
    capturedAt: now,
  };

  store.contributions.push(record);
  await writeStore(store, customPath);
  return { ...record };
}

export async function addProgressUpdate(
  input: {
    title: string;
    body: string;
    milestoneAmountPaise?: number | null;
  },
  customPath?: string
): Promise<ProgressUpdate> {
  const store = await readStore(customPath);
  const update: ProgressUpdate = {
    id: store.nextUpdateId++,
    title: input.title.trim(),
    body: input.body.trim(),
    milestoneAmountPaise: input.milestoneAmountPaise ?? null,
    createdAt: new Date().toISOString(),
  };
  store.updates.push(update);
  await writeStore(store, customPath);
  return { ...update };
}

export async function getCampaignSummary(options?: {
  supporterLimit?: number;
  updateLimit?: number;
  dbPath?: string;
}): Promise<CampaignSummary> {
  const store = await readStore(options?.dbPath);
  const supporterLimit = options?.supporterLimit ?? 25;
  const updateLimit = options?.updateLimit ?? 20;

  const targetPaise =
    store.targetAmountPaise || getEnvConfig().targetPaise;

  const captured = store.contributions
    .filter((c) => c.status === "captured")
    .sort((a, b) => {
      const timeA = Date.parse(a.capturedAt ?? a.createdAt);
      const timeB = Date.parse(b.capturedAt ?? b.createdAt);
      return timeB - timeA || b.id - a.id;
    });

  const collectedPaise = captured.reduce((sum, c) => sum + c.amountPaise, 0);
  const remainingPaise = Math.max(0, targetPaise - collectedPaise);
  const percent = calculateProgressPercent(collectedPaise, targetPaise);

  const recentSupporters: PublicSupporter[] = captured
    .slice(0, supporterLimit)
    .map((c) => ({
      id: c.id,
      receiptNo: c.receiptNo,
      displayName:
        c.isAnonymous || !c.donorName.trim()
          ? "Kind Well-Wisher"
          : c.donorName.trim(),
      amountPaise: c.amountPaise,
      message: c.message,
      paymentMethod: c.paymentMethod,
      source: c.source,
      capturedAt: c.capturedAt ?? c.createdAt,
    }));

  const updates = [...store.updates]
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt) || b.id - a.id)
    .slice(0, updateLimit);

  return {
    targetPaise,
    collectedPaise,
    remainingPaise,
    percent,
    supporterCount: captured.length,
    recentSupporters,
    updates,
  };
}

export async function getAdminContributions(
  limit = 100,
  customPath?: string
): Promise<ContributionRecord[]> {
  const store = await readStore(customPath);
  return [...store.contributions]
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt) || b.id - a.id)
    .slice(0, limit);
}
