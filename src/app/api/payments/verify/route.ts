import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  getCampaignSummary,
  markContributionCaptured,
  markContributionFailed,
} from "@/lib/db";
import { isRazorpayConfigured } from "@/lib/env";
import { getRazorpayClient, verifyCheckoutSignature } from "@/lib/razorpay";

const razorpayVerifySchema = z.object({
  mode: z.literal("razorpay").optional(),
  razorpay_order_id: z.string().min(1),
  razorpay_payment_id: z.string().min(1),
  razorpay_signature: z.string().min(1),
});

const demoVerifySchema = z.object({
  mode: z.literal("demo"),
  demo_order_id: z.string().min(1),
  demo_outcome: z.enum(["captured", "failed"]),
  payment_method: z.string().trim().min(1).max(60),
  failure_reason: z.string().trim().max(200).optional(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);

    // Demo Gateway Mode (only allowed when Razorpay live/test keys are not configured)
    if (body && body.mode === "demo") {
      if (isRazorpayConfigured()) {
        return NextResponse.json(
          { error: "Demo payment mode is disabled while Razorpay keys are active." },
          { status: 403 }
        );
      }

      const parsedDemo = demoVerifySchema.safeParse(body);
      if (!parsedDemo.success) {
        return NextResponse.json(
          { error: "Invalid demo payment payload." },
          { status: 400 }
        );
      }

      const { demo_order_id, demo_outcome, payment_method, failure_reason } =
        parsedDemo.data;

      if (demo_outcome === "failed") {
        const attemptId = `pay_demo_fail_${crypto.randomBytes(5).toString("hex")}`;
        await markContributionFailed(demo_order_id, attemptId);
        return NextResponse.json({
          verified: false,
          failed: true,
          failure: {
            orderId: demo_order_id,
            attemptId,
            paymentMethod: payment_method,
            reason:
              failure_reason ||
              "Bank authorization declined or UPI session timed out. No amount was debited.",
            failedAt: new Date().toISOString(),
          },
        });
      }

      const demoPaymentId = `pay_demo_${crypto.randomBytes(6).toString("hex")}`;
      const { contribution } = await markContributionCaptured({
        razorpayOrderId: demo_order_id,
        razorpayPaymentId: demoPaymentId,
        paymentMethod: payment_method,
      });

      if (!contribution) {
        return NextResponse.json(
          { error: "Demo order record not found." },
          { status: 404 }
        );
      }

      return NextResponse.json({
        verified: true,
        receipt: {
          receiptNo: contribution.receiptNo,
          amountPaise: contribution.amountPaise,
          paymentId: contribution.razorpayPaymentId,
          orderId: contribution.razorpayOrderId,
          paymentMethod: contribution.paymentMethod,
          donorName: contribution.isAnonymous
            ? "Kind Well-Wisher"
            : contribution.donorName || "Kind Well-Wisher",
          capturedAt: contribution.capturedAt ?? contribution.createdAt,
        },
        summary: await getCampaignSummary(),
      });
    }

    // Real Razorpay Signature Verification
    const parsed = razorpayVerifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Missing required Razorpay verification fields." },
        { status: 400 }
      );
    }

    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } =
      parsed.data;

    const signatureValid = verifyCheckoutSignature({
      orderId: razorpay_order_id,
      paymentId: razorpay_payment_id,
      signature: razorpay_signature,
    });

    if (!signatureValid) {
      return NextResponse.json(
        { error: "Payment signature verification failed." },
        { status: 400 }
      );
    }

    let paymentMethod = "razorpay";
    try {
      const razorpay = getRazorpayClient();
      const payment = await razorpay.payments.fetch(razorpay_payment_id);
      if (payment.order_id && payment.order_id !== razorpay_order_id) {
        return NextResponse.json(
          { error: "Payment order mismatch detected." },
          { status: 400 }
        );
      }
      if (payment.method) {
        paymentMethod = String(payment.method).toUpperCase();
      }
    } catch (fetchErr) {
      console.warn("Could not fetch payment metadata from Razorpay:", fetchErr);
    }

    const { contribution } = await markContributionCaptured({
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id,
      paymentMethod,
    });

    if (!contribution) {
      return NextResponse.json(
        { error: "Order record not found for verification." },
        { status: 404 }
      );
    }

    const summary = await getCampaignSummary();

    return NextResponse.json({
      verified: true,
      receipt: {
        receiptNo: contribution.receiptNo,
        amountPaise: contribution.amountPaise,
        paymentId: contribution.razorpayPaymentId,
        orderId: contribution.razorpayOrderId,
        paymentMethod: contribution.paymentMethod,
        donorName: contribution.isAnonymous
          ? "Kind Well-Wisher"
          : contribution.donorName || "Kind Well-Wisher",
        capturedAt: contribution.capturedAt ?? contribution.createdAt,
      },
      summary,
    });
  } catch (error) {
    console.error("Verify payment failed:", error);
    return NextResponse.json(
      { error: "Could not verify payment. Please contact support with your payment ID." },
      { status: 500 }
    );
  }
}
