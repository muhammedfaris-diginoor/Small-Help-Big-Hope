"use client";

import { useId, useState } from "react";
import {
  AlertCircle,
  Heart,
  Loader2,
  Lock,
  ShieldCheck,
  Sparkles,
  Target,
} from "lucide-react";
import { CAMPAIGN_COPY } from "@/lib/campaign-copy";
import type { CampaignSummary } from "@/lib/db";
import { formatINR, formatINRFromRupees } from "@/lib/format";
import type { DemoOrderPayload, FailedPaymentData } from "./DemoCheckoutModal";
import type { VerifiedReceiptData } from "./ReceiptModal";

interface RazorpayHandlerResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayCheckoutInstance {
  open: () => void;
  on: (
    event: string,
    handler: (response: { error?: { description?: string } }) => void
  ) => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayCheckoutInstance;
  }
}

export interface RetryCheckoutPayload {
  amountInr: number;
  donorName: string;
  donorEmail: string;
  donorPhone: string;
  message: string;
  isAnonymous: boolean;
}

interface GoalAndCheckoutCardProps {
  summary: CampaignSummary;
  razorpayConfigured: boolean;
  onPaymentVerified: (
    nextSummary: CampaignSummary,
    receipt: VerifiedReceiptData
  ) => void;
  onDemoOrderCreated: (
    order: DemoOrderPayload,
    retryPayload: RetryCheckoutPayload
  ) => void;
  onPaymentFailed: (
    failure: FailedPaymentData,
    retryPayload: RetryCheckoutPayload
  ) => void;
}

export function GoalAndCheckoutCard({
  summary,
  razorpayConfigured,
  onPaymentVerified,
  onDemoOrderCreated,
  onPaymentFailed,
}: GoalAndCheckoutCardProps) {
  const customAmountId = useId();
  const donorNameId = useId();

  const [selectedAmount, setSelectedAmount] = useState<number>(1000);
  const [customAmountInput, setCustomAmountInput] = useState<string>("1000");
  const [donorName, setDonorName] = useState<string>("");
  const [donorEmail, setDonorEmail] = useState<string>("");
  const [donorPhone, setDonorPhone] = useState<string>("");
  const [message, setMessage] = useState<string>("");
  const [isAnonymous, setIsAnonymous] = useState<boolean>(false);
  const [showOptionalFields, setShowOptionalFields] = useState<boolean>(false);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>("");

  const numericAmount = Number(customAmountInput);
  const isValidAmount =
    Number.isFinite(numericAmount) &&
    numericAmount >= CAMPAIGN_COPY.minAmountInr &&
    numericAmount <= CAMPAIGN_COPY.maxAmountInr;

  function selectPreset(amount: number) {
    setSelectedAmount(amount);
    setCustomAmountInput(String(amount));
    setErrorMessage("");
  }

  function handleCustomAmountChange(value: string) {
    const cleaned = value.replace(/[^\d.]/g, "");
    setCustomAmountInput(cleaned);
    const parsed = Number(cleaned);
    if (Number.isFinite(parsed)) {
      setSelectedAmount(parsed);
    }
    setErrorMessage("");
  }

  async function handleContribute(event: React.FormEvent) {
    event.preventDefault();
    setErrorMessage("");

    if (!isValidAmount) {
      setErrorMessage(
        `Please enter an amount between ₹${CAMPAIGN_COPY.minAmountInr} and ${formatINRFromRupees(
          CAMPAIGN_COPY.maxAmountInr
        )}.`
      );
      return;
    }

    setIsProcessing(true);

    const payload: RetryCheckoutPayload = {
      amountInr: numericAmount,
      donorName: isAnonymous ? "" : donorName,
      donorEmail,
      donorPhone,
      message,
      isAnonymous,
    };

    try {
      const orderRes = await fetch("/api/payments/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const orderData = await orderRes.json();
      if (!orderRes.ok) {
        throw new Error(orderData.error || "Unable to create payment order.");
      }

      if (orderData.mode === "demo") {
        setIsProcessing(false);
        onDemoOrderCreated(
          {
            orderId: orderData.orderId,
            amountPaise: orderData.amountPaise,
            receiptNo: orderData.receiptNo,
            donorName: isAnonymous
              ? "Kind Well-Wisher"
              : donorName.trim() || "Kind Well-Wisher",
          },
          payload
        );
        return;
      }

      if (typeof window === "undefined" || !window.Razorpay) {
        throw new Error(
          "Razorpay Checkout is still loading or blocked by your browser. Please refresh or disable ad-blockers for checkout.razorpay.com."
        );
      }

      const rzp = new window.Razorpay({
        key: orderData.keyId,
        amount: orderData.amountPaise,
        currency: orderData.currency,
        name: CAMPAIGN_COPY.brandTitle,
        description: `${CAMPAIGN_COPY.goalSubtitle} Support`,
        order_id: orderData.orderId,
        prefill: {
          name: isAnonymous ? undefined : donorName || undefined,
          email: donorEmail || undefined,
          contact: donorPhone || undefined,
        },
        notes: {
          receiptNo: orderData.receiptNo,
        },
        theme: {
          color: "#145346",
        },
        modal: {
          ondismiss: () => {
            setIsProcessing(false);
          },
        },
        handler: async (response: RazorpayHandlerResponse) => {
          try {
            const verifyRes = await fetch("/api/payments/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(response),
            });
            const verifyData = await verifyRes.json();
            if (!verifyRes.ok) {
              throw new Error(
                verifyData.error || "Payment verification failed."
              );
            }

            setDonorName("");
            setDonorEmail("");
            setDonorPhone("");
            setMessage("");
            setIsAnonymous(false);
            onPaymentVerified(verifyData.summary, verifyData.receipt);
          } catch (err) {
            setErrorMessage(
              err instanceof Error
                ? err.message
                : "Could not verify payment. Please save your Payment ID."
            );
          } finally {
            setIsProcessing(false);
          }
        },
      });

      rzp.on("payment.failed", (failure) => {
        setIsProcessing(false);
        onPaymentFailed(
          {
            orderId: orderData.orderId,
            attemptId: "razorpay_attempt_failed",
            amountPaise: orderData.amountPaise,
            paymentMethod: "Razorpay",
            reason:
              failure.error?.description ||
              "Payment was not completed. No amount was deducted.",
            failedAt: new Date().toISOString(),
          },
          payload
        );
      });

      rzp.open();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Could not launch payment checkout."
      );
      setIsProcessing(false);
    }
  }

  const progressWidth = `${Math.max(summary.percent > 0 ? 2 : 0, summary.percent)}%`;

  return (
    <section
      id="contribute"
      className="overflow-hidden rounded-3xl border border-emerald-950/10 bg-white shadow-md"
    >
      {/* Goal Header */}
      <div className="bg-gradient-to-r from-[#0f3d34] via-[#145346] to-[#176050] px-6 py-5 text-white">
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-amber-300">
            <Target className="h-6 w-6" />
          </div>
          <div>
            <div className="text-lg font-extrabold tracking-tight">
              {CAMPAIGN_COPY.goalTitle}
            </div>
            <div className="text-sm font-medium text-emerald-100/90">
              {CAMPAIGN_COPY.goalSubtitle}
            </div>
          </div>
        </div>
      </div>

      {/* Progress Meter */}
      <div className="border-b border-emerald-900/10 px-6 py-5">
        <div className="text-center">
          <div className="tabular-nums text-3xl font-extrabold tracking-tight text-[#0f3d34] sm:text-4xl">
            {formatINR(summary.targetPaise)}
          </div>
          <div className="mt-0.5 text-xs font-semibold tracking-wider text-[#52665e] uppercase">
            Target Amount (40 Lakhs)
          </div>
        </div>

        <div className="mt-4 h-3.5 w-full overflow-hidden rounded-full bg-[#e4ece7]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#1d8a56] to-[#26a669] transition-all duration-700"
            style={{ width: progressWidth }}
          />
        </div>

        <div className="mt-3 flex items-baseline justify-between gap-2 text-sm">
          <div>
            <div className="tabular-nums text-base font-extrabold text-[#145346]">
              {formatINR(summary.collectedPaise)}
            </div>
            <div className="text-xs font-medium text-[#52665e]">Collected</div>
          </div>
          <div className="text-right">
            <div className="tabular-nums text-base font-extrabold text-[#182722]">
              {formatINR(summary.remainingPaise)}
            </div>
            <div className="text-xs font-medium text-[#52665e]">Remaining</div>
          </div>
        </div>

        <div className="mt-3.5 flex items-center justify-center gap-2">
          <span className="tabular-nums rounded-full bg-[#dcf0e4] px-3.5 py-1 text-sm font-extrabold text-[#0f3d34]">
            {summary.percent}%
          </span>
          <span className="text-sm font-semibold text-[#42574f]">
            of our goal
          </span>
          <span className="text-xs text-[#52665e]">
            • {summary.supporterCount}{" "}
            {summary.supporterCount === 1 ? "supporter" : "supporters"}
          </span>
        </div>
      </div>

      {/* Contribute Form */}
      <form onSubmit={handleContribute} className="px-6 py-5">
        <div className="flex items-center justify-center gap-2 text-center">
          <Heart className="h-4 w-4 fill-rose-500 text-rose-500" />
          <h3 className="text-base font-extrabold text-[#0f3d34]">
            Contribute Now
          </h3>
        </div>

        <p className="mt-2 text-center text-xs leading-relaxed text-[#52665e]">
          {CAMPAIGN_COPY.noPressureNote} ❤️
        </p>

        {/* Preset Amount Pills */}
        <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-5">
          {CAMPAIGN_COPY.presetAmountsInr.map((amt) => {
            const active = Math.round(selectedAmount) === amt;
            return (
              <button
                key={amt}
                type="button"
                onClick={() => selectPreset(amt)}
                className={`tabular-nums rounded-xl px-2 py-2.5 text-xs font-extrabold transition cursor-pointer sm:text-sm ${
                  active
                    ? "bg-[#0f3d34] text-white shadow-sm ring-2 ring-[#0f3d34]/20"
                    : "bg-[#f1f6f3] text-[#0f3d34] hover:bg-[#dfece4]"
                }`}
              >
                ₹{amt.toLocaleString("en-IN")}
              </button>
            );
          })}
        </div>

        {/* Custom Amount */}
        <div className="mt-3">
          <label
            htmlFor={customAmountId}
            className="block text-xs font-bold text-[#42574f]"
          >
            Or enter any comfortable amount (₹)
          </label>
          <div className="relative mt-1">
            <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-base font-extrabold text-[#145346]">
              ₹
            </span>
            <input
              id={customAmountId}
              type="text"
              inputMode="numeric"
              value={customAmountInput}
              onChange={(e) => handleCustomAmountChange(e.target.value)}
              placeholder="Enter amount (min ₹10)"
              className="tabular-nums w-full rounded-xl border border-emerald-900/15 bg-[#f9fcfa] py-2.5 pr-4 pl-8 text-base font-bold text-[#182722] outline-none transition focus:border-[#145346] focus:bg-white focus:ring-2 focus:ring-emerald-700/15"
            />
          </div>
        </div>

        {/* Optional Supporter Details */}
        <div className="mt-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <label
              htmlFor={donorNameId}
              className="text-xs font-bold text-[#42574f]"
            >
              Your Name (optional)
            </label>
            <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#52665e] cursor-pointer">
              <input
                type="checkbox"
                checked={isAnonymous}
                onChange={(e) => setIsAnonymous(e.target.checked)}
                className="h-3.5 w-3.5 rounded accent-[#145346]"
              />
              Hide name publicly
            </label>
          </div>

          <input
            id={donorNameId}
            type="text"
            value={donorName}
            disabled={isAnonymous}
            onChange={(e) => setDonorName(e.target.value)}
            placeholder={
              isAnonymous ? "Shown as Kind Well-Wisher" : "Friend / Well-Wisher"
            }
            maxLength={80}
            className="w-full rounded-xl border border-emerald-900/15 bg-[#f9fcfa] px-3.5 py-2 text-sm text-[#182722] outline-none transition focus:border-[#145346] focus:bg-white disabled:opacity-60"
          />

          <input
            type="text"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Optional good wishes or note of encouragement"
            maxLength={280}
            className="w-full rounded-xl border border-emerald-900/15 bg-[#f9fcfa] px-3.5 py-2 text-sm text-[#182722] outline-none transition focus:border-[#145346] focus:bg-white"
          />

          <button
            type="button"
            onClick={() => setShowOptionalFields((prev) => !prev)}
            className="text-xs font-semibold text-[#145346] hover:underline cursor-pointer"
          >
            {showOptionalFields
              ? "Hide email & phone for receipt"
              : "+ Add email or phone for receipt (optional)"}
          </button>

          {showOptionalFields ? (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <input
                type="email"
                value={donorEmail}
                onChange={(e) => setDonorEmail(e.target.value)}
                placeholder="Email (optional)"
                className="w-full rounded-xl border border-emerald-900/15 bg-[#f9fcfa] px-3 py-2 text-xs text-[#182722] outline-none focus:border-[#145346] focus:bg-white"
              />
              <input
                type="tel"
                value={donorPhone}
                onChange={(e) => setDonorPhone(e.target.value)}
                placeholder="Phone (optional)"
                className="w-full rounded-xl border border-emerald-900/15 bg-[#f9fcfa] px-3 py-2 text-xs text-[#182722] outline-none focus:border-[#145346] focus:bg-white"
              />
            </div>
          ) : null}
        </div>

        {!razorpayConfigured ? (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-200 bg-[#eef7f2] p-3 text-xs text-[#145346]">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#1d8a56]" />
            <div>
              <span className="font-bold">Interactive Demo Gateway Active:</span>{" "}
              Test UPI, Cards, Netbanking, Wallets, Success &amp; Failed screens
              right now. Add Razorpay keys in{" "}
              <code className="rounded bg-white px-1 font-mono">.env.local</code>{" "}
              anytime to switch to live Razorpay.
            </div>
          </div>
        ) : null}

        {errorMessage ? (
          <div
            role="alert"
            className="mt-3 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <span>{errorMessage}</span>
          </div>
        ) : null}

        {/* Primary CTA */}
        <button
          type="submit"
          disabled={isProcessing || !isValidAmount}
          className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#f5b82e] px-5 py-3.5 text-base font-extrabold text-[#182722] shadow-sm transition hover:bg-[#e5a619] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
        >
          {isProcessing ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" />
              {razorpayConfigured
                ? "Opening Razorpay Checkout..."
                : "Preparing Payment Gateway..."}
            </>
          ) : (
            <>
              <Lock className="h-4 w-4" />
              {isValidAmount
                ? razorpayConfigured
                  ? `Contribute ${formatINRFromRupees(numericAmount)} via Razorpay`
                  : `Contribute ${formatINRFromRupees(numericAmount)} Now`
                : "Enter Valid Amount"}
            </>
          )}
        </button>

        <div className="mt-3 flex flex-col items-center gap-1 text-center">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#145346]">
            <ShieldCheck className="h-3.5 w-3.5" />
            {razorpayConfigured
              ? "100% Secured by Razorpay Payment Gateway"
              : "Demo Gateway Active • Razorpay-Ready Architecture"}
          </div>
          <p className="text-[11px] text-[#52665e]">
            Supports UPI QR · GPay · PhonePe · Paytm · Cards · Netbanking · Wallets
          </p>
        </div>
      </form>
    </section>
  );
}
