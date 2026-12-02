"use client";

import { useState } from "react";
import type { CampaignSummary } from "@/lib/db";
import { CampaignHero } from "./CampaignHero";
import {
  DemoCheckoutModal,
  type DemoOrderPayload,
  type FailedPaymentData,
} from "./DemoCheckoutModal";
import { Footer } from "./Footer";
import {
  GoalAndCheckoutCard,
  type RetryCheckoutPayload,
} from "./GoalAndCheckoutCard";
import { Navbar } from "./Navbar";
import { PaymentFailedModal } from "./PaymentFailedModal";
import { ProgressUpdatesCard } from "./ProgressUpdatesCard";
import { ReceiptModal, type VerifiedReceiptData } from "./ReceiptModal";
import { StorySection } from "./StorySection";
import { SupportersWall } from "./SupportersWall";

interface CampaignClientShellProps {
  initialSummary: CampaignSummary;
  razorpayConfigured: boolean;
}

export function CampaignClientShell({
  initialSummary,
  razorpayConfigured,
}: CampaignClientShellProps) {
  const [summary, setSummary] = useState<CampaignSummary>(initialSummary);
  const [demoOrder, setDemoOrder] = useState<DemoOrderPayload | null>(null);
  const [retryPayload, setRetryPayload] = useState<RetryCheckoutPayload | null>(
    null
  );
  const [receipt, setReceipt] = useState<VerifiedReceiptData | null>(null);
  const [failedPayment, setFailedPayment] = useState<FailedPaymentData | null>(
    null
  );

  function handlePaymentVerified(
    nextSummary: CampaignSummary,
    verifiedReceipt: VerifiedReceiptData
  ) {
    setSummary(nextSummary);
    setReceipt(verifiedReceipt);
  }

  function handleDemoOrderCreated(
    order: DemoOrderPayload,
    payload: RetryCheckoutPayload
  ) {
    setFailedPayment(null);
    setRetryPayload(payload);
    setDemoOrder(order);
  }

  function handlePaymentFailed(
    failure: FailedPaymentData,
    payload: RetryCheckoutPayload
  ) {
    setRetryPayload(payload);
    setFailedPayment(failure);
  }

  async function handleDemoComplete(result: {
    outcome: "captured" | "failed";
    paymentMethod: string;
    failureReason?: string;
  }) {
    if (!demoOrder) return;
    const currentOrder = demoOrder;

    const verifyRes = await fetch("/api/payments/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mode: "demo",
        demo_order_id: currentOrder.orderId,
        demo_outcome: result.outcome,
        payment_method: result.paymentMethod,
        failure_reason: result.failureReason,
      }),
    });

    const data = await verifyRes.json();
    setDemoOrder(null);

    if (verifyRes.ok && data.verified) {
      setSummary(data.summary);
      setReceipt(data.receipt);
      return;
    }

    setFailedPayment({
      orderId: currentOrder.orderId,
      attemptId: data?.failure?.attemptId || "pay_demo_failed",
      amountPaise: currentOrder.amountPaise,
      paymentMethod: result.paymentMethod,
      reason:
        data?.failure?.reason ||
        data?.error ||
        "Payment could not be completed. No amount was debited.",
      failedAt: data?.failure?.failedAt || new Date().toISOString(),
    });
  }

  async function handleRetryFromFailed() {
    setFailedPayment(null);
    if (!retryPayload) return;

    const orderRes = await fetch("/api/payments/create-order", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(retryPayload),
    });
    const orderData = await orderRes.json();
    if (orderRes.ok && orderData.mode === "demo") {
      setDemoOrder({
        orderId: orderData.orderId,
        amountPaise: orderData.amountPaise,
        receiptNo: orderData.receiptNo,
        donorName: retryPayload.isAnonymous
          ? "Kind Well-Wisher"
          : retryPayload.donorName.trim() || "Kind Well-Wisher",
      });
    }
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* Left Column: Hero + Story + Supporters */}
          <div className="space-y-6 lg:col-span-7 xl:col-span-8">
            <CampaignHero />
            {/* Mobile-only Goal Card placement right below hero for faster access */}
            <div className="lg:hidden">
              <GoalAndCheckoutCard
                summary={summary}
                razorpayConfigured={razorpayConfigured}
                onPaymentVerified={handlePaymentVerified}
                onDemoOrderCreated={handleDemoOrderCreated}
                onPaymentFailed={handlePaymentFailed}
              />
            </div>
            <StorySection />
            <SupportersWall
              supporters={summary.recentSupporters}
              supporterCount={summary.supporterCount}
            />
          </div>

          {/* Right Column: Sticky Goal + Payment Checkout + Updates */}
          <aside className="space-y-6 lg:sticky lg:top-22 lg:col-span-5 xl:col-span-4">
            <div className="hidden lg:block">
              <GoalAndCheckoutCard
                summary={summary}
                razorpayConfigured={razorpayConfigured}
                onPaymentVerified={handlePaymentVerified}
                onDemoOrderCreated={handleDemoOrderCreated}
                onPaymentFailed={handlePaymentFailed}
              />
            </div>
            <ProgressUpdatesCard updates={summary.updates} />
          </aside>
        </div>
      </main>

      <Footer />

      <DemoCheckoutModal
        order={demoOrder}
        onClose={() => setDemoOrder(null)}
        onComplete={handleDemoComplete}
      />

      <PaymentFailedModal
        failure={failedPayment}
        onRetry={handleRetryFromFailed}
        onClose={() => setFailedPayment(null)}
      />

      <ReceiptModal receipt={receipt} onClose={() => setReceipt(null)} />
    </div>
  );
}
