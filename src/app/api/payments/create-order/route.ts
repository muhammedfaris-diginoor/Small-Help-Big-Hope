import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { CAMPAIGN_COPY } from "@/lib/campaign-copy";
import { createPendingContribution } from "@/lib/db";
import { getEnvConfig, isRazorpayConfigured } from "@/lib/env";
import { getRazorpayClient } from "@/lib/razorpay";

const createOrderSchema = z.object({
  amountInr: z
    .number({ invalid_type_error: "Please enter a valid contribution amount." })
    .min(
      CAMPAIGN_COPY.minAmountInr,
      `Minimum contribution is ₹${CAMPAIGN_COPY.minAmountInr}.`
    )
    .max(
      CAMPAIGN_COPY.maxAmountInr,
      `Maximum single contribution is ₹${CAMPAIGN_COPY.maxAmountInr.toLocaleString("en-IN")}.`
    ),
  donorName: z.string().trim().max(80).optional().default(""),
  donorEmail: z
    .string()
    .trim()
    .max(120)
    .refine(
      (val) => val === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val),
      "Please enter a valid email address."
    )
    .optional()
    .default(""),
  donorPhone: z
    .string()
    .trim()
    .max(20)
    .refine(
      (val) => val === "" || /^[+\d\s()-]{7,20}$/.test(val),
      "Please enter a valid phone number."
    )
    .optional()
    .default(""),
  message: z.string().trim().max(280).optional().default(""),
  isAnonymous: z.boolean().optional().default(false),
});

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = createOrderSchema.safeParse(body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0]?.message || "Invalid input.";
      return NextResponse.json({ error: firstIssue }, { status: 400 });
    }

    const { amountInr, donorName, donorEmail, donorPhone, message, isAnonymous } =
      parsed.data;
    const amountPaise = Math.round(amountInr * 100);
    const receiptRef = `shbh_${crypto.randomBytes(6).toString("hex")}`;

    if (!isRazorpayConfigured()) {
      const demoOrderId = `order_demo_${crypto.randomBytes(6).toString("hex")}`;
      const record = await createPendingContribution({
        razorpayOrderId: demoOrderId,
        amountPaise,
        currency: "INR",
        donorName,
        donorEmail,
        donorPhone,
        message,
        isAnonymous,
      });

      return NextResponse.json({
        mode: "demo",
        orderId: demoOrderId,
        amountPaise,
        currency: "INR",
        keyId: "rzp_demo_mode",
        receiptNo: record.receiptNo,
      });
    }

    const razorpay = getRazorpayClient();
    const order = await razorpay.orders.create({
      amount: amountPaise,
      currency: "INR",
      receipt: receiptRef,
      notes: {
        campaign: "Small Help, Big Hope",
        donorName: isAnonymous ? "Anonymous" : donorName || "Well-Wisher",
        isAnonymous: isAnonymous ? "true" : "false",
      },
    });

    const record = await createPendingContribution({
      razorpayOrderId: order.id,
      amountPaise: Number(order.amount),
      currency: order.currency,
      donorName,
      donorEmail,
      donorPhone,
      message,
      isAnonymous,
    });

    const { razorpayKeyId } = getEnvConfig();

    return NextResponse.json({
      mode: "razorpay",
      orderId: order.id,
      amountPaise: Number(order.amount),
      currency: order.currency,
      keyId: razorpayKeyId,
      receiptNo: record.receiptNo,
    });
  } catch (error: unknown) {
    console.error("Create payment order failed:", error);
    const rzpError = error as {
      statusCode?: number;
      error?: { description?: string; code?: string };
      message?: string;
    };
    const detail =
      rzpError?.error?.description ||
      rzpError?.message ||
      "Could not initiate payment order. Please try again.";
    return NextResponse.json(
      { error: detail },
      { status: rzpError?.statusCode && rzpError.statusCode >= 400 ? rzpError.statusCode : 500 }
    );
  }
}
