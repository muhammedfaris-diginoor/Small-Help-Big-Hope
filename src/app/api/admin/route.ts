import { NextResponse } from "next/server";
import { z } from "zod";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import {
  addProgressUpdate,
  getAdminContributions,
  getCampaignSummary,
  recordOfflineContribution,
} from "@/lib/db";

export const dynamic = "force-dynamic";

const adminActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("add_update"),
    title: z.string().trim().min(2, "Update title is required.").max(120),
    body: z.string().trim().min(4, "Update message is required.").max(1200),
    milestoneAmountInr: z
      .number()
      .nonnegative()
      .max(100000000)
      .nullable()
      .optional(),
  }),
  z.object({
    action: z.literal("add_offline_contribution"),
    amountInr: z
      .number()
      .min(1, "Amount must be at least ₹1.")
      .max(4000000, "Amount exceeds campaign target."),
    donorName: z.string().trim().min(1, "Supporter name is required.").max(80),
    message: z.string().trim().max(280).optional().default(""),
    paymentMethod: z
      .string()
      .trim()
      .max(50)
      .optional()
      .default("Direct Bank / UPI"),
    isAnonymous: z.boolean().optional().default(false),
  }),
]);

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const summary = await getCampaignSummary({ supporterLimit: 50, updateLimit: 50 });
  const contributions = await getAdminContributions(150);

  return NextResponse.json({
    summary,
    contributions,
  });
}

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = adminActionSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message || "Invalid input.";
    return NextResponse.json({ error: firstIssue }, { status: 400 });
  }

  if (parsed.data.action === "add_update") {
    const update = await addProgressUpdate({
      title: parsed.data.title,
      body: parsed.data.body,
      milestoneAmountPaise:
        typeof parsed.data.milestoneAmountInr === "number"
          ? Math.round(parsed.data.milestoneAmountInr * 100)
          : null,
    });
    return NextResponse.json({
      ok: true,
      update,
      summary: await getCampaignSummary({ supporterLimit: 50, updateLimit: 50 }),
    });
  }

  const contribution = await recordOfflineContribution({
    amountPaise: Math.round(parsed.data.amountInr * 100),
    donorName: parsed.data.donorName,
    message: parsed.data.message,
    paymentMethod: parsed.data.paymentMethod,
    isAnonymous: parsed.data.isAnonymous,
  });

  return NextResponse.json({
    ok: true,
    contribution,
    summary: await getCampaignSummary({ supporterLimit: 50, updateLimit: 50 }),
  });
}
