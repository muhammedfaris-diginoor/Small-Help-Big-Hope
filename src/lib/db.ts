import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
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

const dbCache = new Map<string, DatabaseSync>();

function initSchema(db: DatabaseSync, targetPaise: number) {
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA busy_timeout = 5000;

    CREATE TABLE IF NOT EXISTS campaign_settings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      title TEXT NOT NULL,
      subtitle TEXT NOT NULL,
      target_amount_paise INTEGER NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS contributions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      receipt_no TEXT NOT NULL UNIQUE,
      razorpay_order_id TEXT UNIQUE,
      razorpay_payment_id TEXT UNIQUE,
      amount_paise INTEGER NOT NULL CHECK (amount_paise > 0),
      currency TEXT NOT NULL DEFAULT 'INR',
      donor_name TEXT NOT NULL DEFAULT '',
      donor_email TEXT NOT NULL DEFAULT '',
      donor_phone TEXT NOT NULL DEFAULT '',
      message TEXT NOT NULL DEFAULT '',
      is_anonymous INTEGER NOT NULL DEFAULT 0,
      payment_method TEXT NOT NULL DEFAULT '',
      source TEXT NOT NULL DEFAULT 'razorpay',
      status TEXT NOT NULL DEFAULT 'created',
      created_at TEXT NOT NULL,
      captured_at TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_contributions_status_captured
      ON contributions (status, captured_at DESC);

    CREATE TABLE IF NOT EXISTS progress_updates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      milestone_amount_paise INTEGER,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS webhook_events (
      event_id TEXT PRIMARY KEY,
      event_type TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      processed_at TEXT NOT NULL
    );
  `);

  const now = new Date().toISOString();
  const existingCampaign = db
    .prepare("SELECT id, target_amount_paise FROM campaign_settings WHERE id = 1")
    .get() as { id: number; target_amount_paise: number } | undefined;

  if (!existingCampaign) {
    db.prepare(
      `INSERT INTO campaign_settings (id, title, subtitle, target_amount_paise, updated_at)
       VALUES (1, ?, ?, ?, ?)`
    ).run("Small Help, Big Hope", "Bank Loan Closure", targetPaise, now);
  }

  const updateCount = db
    .prepare("SELECT COUNT(*) as count FROM progress_updates")
    .get() as { count: number };

  if (updateCount.count === 0) {
    db.prepare(
      `INSERT INTO progress_updates (title, body, milestone_amount_paise, created_at)
       VALUES (?, ?, ?, ?)`
    ).run(
      "Campaign Launched",
      "Thank you for visiting and supporting this journey toward closing the bank loan. Every contribution and good wish brings us closer to a fresh start.",
      0,
      now
    );
  }
}

export function getDb(customPath?: string): DatabaseSync {
  const env = getEnvConfig();
  const resolvedPath = customPath ?? env.dbPath;
  const cached = dbCache.get(resolvedPath);
  if (cached) return cached;

  if (resolvedPath !== ":memory:") {
    const dir = path.dirname(resolvedPath);
    fs.mkdirSync(dir, { recursive: true });
  }

  const db = new DatabaseSync(resolvedPath);
  initSchema(db, env.targetPaise);
  dbCache.set(resolvedPath, db);
  return db;
}

export function closeDbForTests(customPath: string) {
  const db = dbCache.get(customPath);
  if (db) {
    db.close();
    dbCache.delete(customPath);
  }
}

function generateReceiptNo(): string {
  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `SHBH-${year}-${suffix}`;
}

function mapContributionRow(row: Record<string, unknown>): ContributionRecord {
  return {
    id: Number(row.id),
    receiptNo: String(row.receipt_no),
    razorpayOrderId: row.razorpay_order_id ? String(row.razorpay_order_id) : null,
    razorpayPaymentId: row.razorpay_payment_id ? String(row.razorpay_payment_id) : null,
    amountPaise: Number(row.amount_paise),
    currency: String(row.currency),
    donorName: String(row.donor_name ?? ""),
    donorEmail: String(row.donor_email ?? ""),
    donorPhone: String(row.donor_phone ?? ""),
    message: String(row.message ?? ""),
    isAnonymous: Number(row.is_anonymous) === 1,
    paymentMethod: String(row.payment_method ?? ""),
    source: (String(row.source) as ContributionSource) || "razorpay",
    status: (String(row.status) as ContributionStatus) || "created",
    createdAt: String(row.created_at),
    capturedAt: row.captured_at ? String(row.captured_at) : null,
  };
}

export function createPendingContribution(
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
): ContributionRecord {
  const db = getDb(customPath);
  const now = new Date().toISOString();
  const receiptNo = generateReceiptNo();

  const stmt = db.prepare(`
    INSERT INTO contributions (
      receipt_no, razorpay_order_id, amount_paise, currency,
      donor_name, donor_email, donor_phone, message, is_anonymous,
      source, status, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'razorpay', 'created', ?)
  `);

  const result = stmt.run(
    receiptNo,
    input.razorpayOrderId,
    input.amountPaise,
    input.currency ?? "INR",
    (input.donorName ?? "").trim(),
    (input.donorEmail ?? "").trim(),
    (input.donorPhone ?? "").trim(),
    (input.message ?? "").trim(),
    input.isAnonymous ? 1 : 0,
    now
  );

  const inserted = db
    .prepare("SELECT * FROM contributions WHERE id = ?")
    .get(Number(result.lastInsertRowid)) as Record<string, unknown>;

  return mapContributionRow(inserted);
}

export function markContributionCaptured(
  input: {
    razorpayOrderId: string;
    razorpayPaymentId: string;
    paymentMethod?: string;
    amountPaise?: number;
  },
  customPath?: string
): { contribution: ContributionRecord | null; alreadyCaptured: boolean } {
  const db = getDb(customPath);
  const now = new Date().toISOString();

  db.exec("BEGIN IMMEDIATE");
  try {
    let existing = db
      .prepare("SELECT * FROM contributions WHERE razorpay_order_id = ?")
      .get(input.razorpayOrderId) as Record<string, unknown> | undefined;

    if (!existing && input.razorpayPaymentId) {
      existing = db
        .prepare("SELECT * FROM contributions WHERE razorpay_payment_id = ?")
        .get(input.razorpayPaymentId) as Record<string, unknown> | undefined;
    }

    if (!existing) {
      db.exec("COMMIT");
      return { contribution: null, alreadyCaptured: false };
    }

    if (String(existing.status) === "captured") {
      db.exec("COMMIT");
      return {
        contribution: mapContributionRow(existing),
        alreadyCaptured: true,
      };
    }

    const nextMethod = input.paymentMethod?.trim() || String(existing.payment_method || "razorpay");
    db.prepare(
      `UPDATE contributions
       SET status = 'captured',
           razorpay_payment_id = COALESCE(NULLIF(?, ''), razorpay_payment_id),
           payment_method = ?,
           captured_at = ?
       WHERE id = ?`
    ).run(input.razorpayPaymentId, nextMethod, now, Number(existing.id));

    const updated = db
      .prepare("SELECT * FROM contributions WHERE id = ?")
      .get(Number(existing.id)) as Record<string, unknown>;

    db.exec("COMMIT");
    return {
      contribution: mapContributionRow(updated),
      alreadyCaptured: false,
    };
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

export function markContributionFailed(
  razorpayOrderId: string,
  razorpayPaymentId?: string,
  customPath?: string
): void {
  const db = getDb(customPath);
  db.prepare(
    `UPDATE contributions
     SET status = 'failed',
         razorpay_payment_id = COALESCE(NULLIF(?, ''), razorpay_payment_id)
     WHERE razorpay_order_id = ? AND status = 'created'`
  ).run(razorpayPaymentId ?? "", razorpayOrderId);
}

export function recordWebhookEventOnce(
  eventId: string,
  eventType: string,
  payloadJson: string,
  customPath?: string
): boolean {
  const db = getDb(customPath);
  const now = new Date().toISOString();
  const result = db
    .prepare(
      `INSERT OR IGNORE INTO webhook_events (event_id, event_type, payload_json, processed_at)
       VALUES (?, ?, ?, ?)`
    )
    .run(eventId, eventType, payloadJson, now);
  return Number(result.changes) > 0;
}

export function recordOfflineContribution(
  input: {
    amountPaise: number;
    donorName: string;
    message?: string;
    paymentMethod?: string;
    isAnonymous?: boolean;
  },
  customPath?: string
): ContributionRecord {
  const db = getDb(customPath);
  const now = new Date().toISOString();
  const receiptNo = generateReceiptNo();

  const result = db
    .prepare(
      `INSERT INTO contributions (
        receipt_no, amount_paise, currency, donor_name, message,
        is_anonymous, payment_method, source, status, created_at, captured_at
      ) VALUES (?, ?, 'INR', ?, ?, ?, ?, 'offline', 'captured', ?, ?)`
    )
    .run(
      receiptNo,
      input.amountPaise,
      input.donorName.trim(),
      (input.message ?? "").trim(),
      input.isAnonymous ? 1 : 0,
      (input.paymentMethod ?? "Direct Bank / UPI").trim(),
      now,
      now
    );

  const row = db
    .prepare("SELECT * FROM contributions WHERE id = ?")
    .get(Number(result.lastInsertRowid)) as Record<string, unknown>;

  return mapContributionRow(row);
}

export function addProgressUpdate(
  input: {
    title: string;
    body: string;
    milestoneAmountPaise?: number | null;
  },
  customPath?: string
): ProgressUpdate {
  const db = getDb(customPath);
  const now = new Date().toISOString();
  const result = db
    .prepare(
      `INSERT INTO progress_updates (title, body, milestone_amount_paise, created_at)
       VALUES (?, ?, ?, ?)`
    )
    .run(
      input.title.trim(),
      input.body.trim(),
      input.milestoneAmountPaise ?? null,
      now
    );

  const row = db
    .prepare("SELECT * FROM progress_updates WHERE id = ?")
    .get(Number(result.lastInsertRowid)) as Record<string, unknown>;

  return {
    id: Number(row.id),
    title: String(row.title),
    body: String(row.body),
    milestoneAmountPaise:
      row.milestone_amount_paise === null || row.milestone_amount_paise === undefined
        ? null
        : Number(row.milestone_amount_paise),
    createdAt: String(row.created_at),
  };
}

export function getCampaignSummary(
  options?: { supporterLimit?: number; updateLimit?: number; dbPath?: string }
): CampaignSummary {
  const db = getDb(options?.dbPath);
  const supporterLimit = options?.supporterLimit ?? 25;
  const updateLimit = options?.updateLimit ?? 20;

  const settings = db
    .prepare("SELECT target_amount_paise FROM campaign_settings WHERE id = 1")
    .get() as { target_amount_paise: number } | undefined;

  const targetPaise = settings?.target_amount_paise ?? getEnvConfig().targetPaise;

  const totals = db
    .prepare(
      `SELECT
         COALESCE(SUM(amount_paise), 0) AS collected_paise,
         COUNT(*) AS supporter_count
       FROM contributions
       WHERE status = 'captured'`
    )
    .get() as { collected_paise: number; supporter_count: number };

  const collectedPaise = Number(totals.collected_paise ?? 0);
  const remainingPaise = Math.max(0, targetPaise - collectedPaise);
  const percent = calculateProgressPercent(collectedPaise, targetPaise);

  const supporterRows = db
    .prepare(
      `SELECT id, receipt_no, donor_name, amount_paise, message, is_anonymous,
              payment_method, source, captured_at, created_at
       FROM contributions
       WHERE status = 'captured'
       ORDER BY COALESCE(captured_at, created_at) DESC, id DESC
       LIMIT ?`
    )
    .all(supporterLimit) as Record<string, unknown>[];

  const recentSupporters: PublicSupporter[] = supporterRows.map((row) => {
    const isAnon = Number(row.is_anonymous) === 1;
    const rawName = String(row.donor_name ?? "").trim();
    return {
      id: Number(row.id),
      receiptNo: String(row.receipt_no),
      displayName: isAnon || !rawName ? "Kind Well-Wisher" : rawName,
      amountPaise: Number(row.amount_paise),
      message: String(row.message ?? ""),
      paymentMethod: String(row.payment_method ?? ""),
      source: (String(row.source) as ContributionSource) || "razorpay",
      capturedAt: String(row.captured_at ?? row.created_at),
    };
  });

  const updateRows = db
    .prepare(
      `SELECT id, title, body, milestone_amount_paise, created_at
       FROM progress_updates
       ORDER BY created_at DESC, id DESC
       LIMIT ?`
    )
    .all(updateLimit) as Record<string, unknown>[];

  const updates: ProgressUpdate[] = updateRows.map((row) => ({
    id: Number(row.id),
    title: String(row.title),
    body: String(row.body),
    milestoneAmountPaise:
      row.milestone_amount_paise === null || row.milestone_amount_paise === undefined
        ? null
        : Number(row.milestone_amount_paise),
    createdAt: String(row.created_at),
  }));

  return {
    targetPaise,
    collectedPaise,
    remainingPaise,
    percent,
    supporterCount: Number(totals.supporter_count ?? 0),
    recentSupporters,
    updates,
  };
}

export function getAdminContributions(limit = 100, customPath?: string): ContributionRecord[] {
  const db = getDb(customPath);
  const rows = db
    .prepare(
      `SELECT * FROM contributions
       ORDER BY created_at DESC, id DESC
       LIMIT ?`
    )
    .all(limit) as Record<string, unknown>[];

  return rows.map(mapContributionRow);
}
