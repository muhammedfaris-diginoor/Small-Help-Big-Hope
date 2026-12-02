import { NextResponse } from "next/server";
import {
  markContributionCaptured,
  markContributionFailed,
  recordWebhookEventOnce,
} from "@/lib/db";
import { verifyWebhookSignature } from "@/lib/razorpay";

interface RazorpayWebhookPayload {
  event?: string;
  payload?: {
    payment?: {
      entity?: {
        id?: string;
        order_id?: string;
        method?: string;
        amount?: number;
        status?: string;
      };
    };
    order?: {
      entity?: {
        id?: string;
        amount_paid?: number;
      };
    };
  };
}

export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    const signature = request.headers.get("x-razorpay-signature") ?? "";
    const eventId = request.headers.get("x-razorpay-event-id") ?? "";

    if (!verifyWebhookSignature({ rawBody, signature })) {
      return NextResponse.json(
        { error: "Invalid webhook signature." },
        { status: 401 }
      );
    }

    const parsed = JSON.parse(rawBody) as RazorpayWebhookPayload;
    const eventType = parsed.event ?? "unknown";

    if (eventId) {
      const isNew = await recordWebhookEventOnce(eventId, eventType, rawBody);
      if (!isNew) {
        return NextResponse.json({ ok: true, duplicate: true });
      }
    }

    const paymentEntity = parsed.payload?.payment?.entity;
    const orderEntity = parsed.payload?.order?.entity;

    if (eventType === "payment.captured" || eventType === "order.paid") {
      const orderId = paymentEntity?.order_id ?? orderEntity?.id ?? "";
      const paymentId = paymentEntity?.id ?? "";
      const method = paymentEntity?.method
        ? String(paymentEntity.method).toUpperCase()
        : "RAZORPAY";

      if (orderId) {
        await markContributionCaptured({
          razorpayOrderId: orderId,
          razorpayPaymentId: paymentId,
          paymentMethod: method,
          amountPaise: paymentEntity?.amount,
        });
      }
    } else if (eventType === "payment.failed") {
      const orderId = paymentEntity?.order_id ?? "";
      if (orderId) {
        await markContributionFailed(orderId, paymentEntity?.id);
      }
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Razorpay webhook processing failed:", error);
    return NextResponse.json(
      { error: "Webhook processing failed." },
      { status: 500 }
    );
  }
}
