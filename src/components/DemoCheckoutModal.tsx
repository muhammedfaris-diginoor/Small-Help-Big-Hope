"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  CreditCard,
  Loader2,
  Lock,
  QrCode,
  ShieldCheck,
  Smartphone,
  Wallet,
  X,
} from "lucide-react";
import { CAMPAIGN_COPY } from "@/lib/campaign-copy";
import { formatINR } from "@/lib/format";

export type DemoPaymentTab = "upi" | "card" | "netbanking" | "wallet";

export interface DemoOrderPayload {
  orderId: string;
  amountPaise: number;
  receiptNo: string;
  donorName: string;
}

export interface FailedPaymentData {
  orderId: string;
  attemptId: string;
  amountPaise: number;
  paymentMethod: string;
  reason: string;
  failedAt: string;
}

interface DemoCheckoutModalProps {
  order: DemoOrderPayload | null;
  onClose: () => void;
  onComplete: (result: {
    outcome: "captured" | "failed";
    paymentMethod: string;
    failureReason?: string;
  }) => Promise<void>;
}

const UPI_APPS = ["GPay", "PhonePe", "Paytm", "BHIM"] as const;
const BANKS = [
  "State Bank of India",
  "HDFC Bank",
  "ICICI Bank",
  "Axis Bank",
  "Federal Bank",
  "Canara Bank",
] as const;
const WALLETS = [
  "Amazon Pay",
  "Paytm Wallet",
  "PhonePe Wallet",
  "Mobikwik",
] as const;

export function DemoCheckoutModal({
  order,
  onClose,
  onComplete,
}: DemoCheckoutModalProps) {
  const [tab, setTab] = useState<DemoPaymentTab>("upi");

  // UPI state
  const [selectedUpiApp, setSelectedUpiApp] = useState<string>("GPay");
  const [upiId, setUpiId] = useState("wellwisher@okaxis");

  // Card state
  const [cardNumber, setCardNumber] = useState("4111 1111 1111 1111");
  const [cardExpiry, setCardExpiry] = useState("12/28");
  const [cardCvv, setCardCvv] = useState("123");
  const [cardName, setCardName] = useState("Kind Supporter");

  // Netbanking & Wallet state
  const [selectedBank, setSelectedBank] = useState<string>("State Bank of India");
  const [selectedWallet, setSelectedWallet] = useState<string>("Amazon Pay");

  const [processingState, setProcessingState] = useState<
    "idle" | "processing-success" | "processing-fail"
  >("idle");
  const [validationError, setValidationError] = useState<string | null>(null);

  if (!order) return null;

  function detectCardNetwork(num: string): string {
    const digits = num.replace(/\D/g, "");
    if (digits.startsWith("4")) return "VISA";
    if (digits.startsWith("5")) return "Mastercard";
    if (digits.startsWith("6")) return "RuPay";
    return "Card";
  }

  function formatCardInput(raw: string): string {
    const digits = raw.replace(/\D/g, "").slice(0, 16);
    return digits.replace(/(\d{4})(?=\d)/g, "$1 ");
  }

  function formatExpiryInput(raw: string): string {
    const digits = raw.replace(/\D/g, "").slice(0, 4);
    if (digits.length >= 3) {
      return `${digits.slice(0, 2)}/${digits.slice(2)}`;
    }
    return digits;
  }

  function getSelectedMethodLabel(): string {
    if (tab === "upi") {
      return `UPI (${selectedUpiApp})`;
    }
    if (tab === "card") {
      const last4 = cardNumber.replace(/\D/g, "").slice(-4) || "1111";
      return `${detectCardNetwork(cardNumber)} •••• ${last4}`;
    }
    if (tab === "netbanking") {
      return `NETBANKING (${selectedBank})`;
    }
    return `WALLET (${selectedWallet})`;
  }

  function validateCurrentTab(): boolean {
    setValidationError(null);
    if (tab === "upi") {
      if (!upiId.trim().includes("@")) {
        setValidationError("Please enter a valid UPI ID (e.g., name@okaxis).");
        return false;
      }
    } else if (tab === "card") {
      const digits = cardNumber.replace(/\D/g, "");
      if (digits.length < 12) {
        setValidationError("Please enter a valid 16-digit card number.");
        return false;
      }
      if (!/^\d{2}\/\d{2}$/.test(cardExpiry)) {
        setValidationError("Please enter expiry in MM/YY format.");
        return false;
      }
      if (cardCvv.trim().length < 3) {
        setValidationError("Please enter a valid 3-digit CVV.");
        return false;
      }
    }
    return true;
  }

  async function triggerOutcome(outcome: "captured" | "failed") {
    if (!validateCurrentTab()) return;
    setProcessingState(
      outcome === "captured" ? "processing-success" : "processing-fail"
    );

    await new Promise((resolve) => setTimeout(resolve, 900));

    const method = getSelectedMethodLabel();
    const failureReason =
      tab === "upi"
        ? `UPI collect request expired or PIN declined in ${selectedUpiApp}. No money was debited.`
        : tab === "card"
          ? "Card issuer declined authorization (3D Secure check failed). No money was debited."
          : tab === "netbanking"
            ? `${selectedBank} session timed out during verification. No money was debited.`
            : `${selectedWallet} payment could not be authorized. No money was debited.`;

    await onComplete({
      outcome,
      paymentMethod: method,
      failureReason: outcome === "failed" ? failureReason : undefined,
    });
    setProcessingState("idle");
  }

  const busy = processingState !== "idle";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="demo-checkout-title"
    >
      <div className="relative w-full max-w-lg overflow-hidden rounded-3xl border border-[#c8ded2] bg-white shadow-2xl">
        {/* Gateway Header */}
        <div className="bg-gradient-to-r from-[#0f3d34] to-[#145346] px-6 py-5 text-white">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="absolute right-4 top-4 rounded-full p-1.5 text-white/80 hover:bg-white/15 hover:text-white disabled:opacity-40 cursor-pointer"
            aria-label="Close payment gateway"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="flex items-center justify-between gap-3 pr-8">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-bold text-[#f5b82e]">
                <ShieldCheck className="h-3.5 w-3.5" />
                Demo Payment Gateway (Razorpay-Ready)
              </div>
              <h3
                id="demo-checkout-title"
                className="mt-1.5 text-lg font-extrabold tracking-tight"
              >
                {CAMPAIGN_COPY.brandTitle}
              </h3>
              <p className="text-xs text-[#cde4db]">
                Order: <span className="font-mono">{order.orderId}</span>
              </p>
            </div>

            <div className="text-right">
              <div className="text-[11px] uppercase tracking-wider text-[#cde4db]">
                Payable
              </div>
              <div className="tabular-nums text-2xl font-extrabold text-white">
                {formatINR(order.amountPaise)}
              </div>
            </div>
          </div>
        </div>

        {/* Method Tabs */}
        <div className="grid grid-cols-4 border-b border-[#e5ede8] bg-[#f7faf8] text-xs font-bold">
          <button
            type="button"
            onClick={() => {
              setTab("upi");
              setValidationError(null);
            }}
            disabled={busy}
            className={`flex flex-col items-center gap-1 py-3 transition cursor-pointer ${
              tab === "upi"
                ? "border-b-2 border-[#145346] bg-white text-[#0f3d34]"
                : "text-[#52665e] hover:text-[#0f3d34]"
            }`}
          >
            <QrCode className="h-4 w-4" />
            <span>UPI / QR</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setTab("card");
              setValidationError(null);
            }}
            disabled={busy}
            className={`flex flex-col items-center gap-1 py-3 transition cursor-pointer ${
              tab === "card"
                ? "border-b-2 border-[#145346] bg-white text-[#0f3d34]"
                : "text-[#52665e] hover:text-[#0f3d34]"
            }`}
          >
            <CreditCard className="h-4 w-4" />
            <span>Card</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setTab("netbanking");
              setValidationError(null);
            }}
            disabled={busy}
            className={`flex flex-col items-center gap-1 py-3 transition cursor-pointer ${
              tab === "netbanking"
                ? "border-b-2 border-[#145346] bg-white text-[#0f3d34]"
                : "text-[#52665e] hover:text-[#0f3d34]"
            }`}
          >
            <Building2 className="h-4 w-4" />
            <span>Netbanking</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setTab("wallet");
              setValidationError(null);
            }}
            disabled={busy}
            className={`flex flex-col items-center gap-1 py-3 transition cursor-pointer ${
              tab === "wallet"
                ? "border-b-2 border-[#145346] bg-white text-[#0f3d34]"
                : "text-[#52665e] hover:text-[#0f3d34]"
            }`}
          >
            <Wallet className="h-4 w-4" />
            <span>Wallets</span>
          </button>
        </div>

        {/* Payment Method Body */}
        <div className="p-6 space-y-4">
          {tab === "upi" && (
            <div className="space-y-4">
              <div className="flex items-center gap-4 rounded-2xl border border-[#d7e3dc] bg-[#f7faf8] p-4">
                <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl border border-[#c8ded2] bg-white p-2 text-[#0f3d34]">
                  {/* Clean crisp decorative QR SVG */}
                  <svg
                    viewBox="0 0 36 36"
                    className="h-full w-full"
                    aria-label="Demo UPI QR Code"
                  >
                    <rect x="2" y="2" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="2" />
                    <rect x="5" y="5" width="4" height="4" fill="currentColor" />
                    <rect x="24" y="2" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="2" />
                    <rect x="27" y="5" width="4" height="4" fill="currentColor" />
                    <rect x="2" y="24" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="2" />
                    <rect x="5" y="27" width="4" height="4" fill="currentColor" />
                    <rect x="15" y="4" width="3" height="3" fill="currentColor" />
                    <rect x="16" y="10" width="4" height="4" fill="currentColor" />
                    <rect x="14" y="16" width="8" height="4" fill="currentColor" />
                    <rect x="4" y="15" width="5" height="3" fill="currentColor" />
                    <rect x="25" y="16" width="7" height="3" fill="currentColor" />
                    <rect x="16" y="24" width="5" height="5" fill="currentColor" />
                    <rect x="25" y="25" width="8" height="8" fill="none" stroke="currentColor" strokeWidth="2" />
                    <rect x="28" y="28" width="2" height="2" fill="currentColor" />
                  </svg>
                </div>
                <div className="text-xs space-y-1">
                  <div className="font-extrabold text-[#0f3d34]">
                    Scan &amp; Pay with any UPI App
                  </div>
                  <p className="text-[#4b635b]">
                    Demo QR for {formatINR(order.amountPaise)} &bull; VPA:{" "}
                    <span className="font-mono font-bold text-[#145346]">
                      smallhelp@okaxis
                    </span>
                  </p>
                </div>
              </div>

              <div>
                <div className="mb-2 text-xs font-bold text-[#253b34]">
                  Pay directly with UPI App
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {UPI_APPS.map((app) => (
                    <button
                      key={app}
                      type="button"
                      onClick={() => setSelectedUpiApp(app)}
                      className={`flex items-center justify-center gap-1 rounded-xl border py-2 text-xs font-bold transition cursor-pointer ${
                        selectedUpiApp === app
                          ? "border-[#145346] bg-[#e3efe7] text-[#0f3d34]"
                          : "border-[#d7e3dc] bg-white text-[#4b635b] hover:bg-[#f7faf8]"
                      }`}
                    >
                      <Smartphone className="h-3.5 w-3.5" />
                      {app}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#253b34]">
                  Or enter UPI ID / VPA
                </label>
                <input
                  type="text"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="yourname@okaxis"
                  className="mt-1.5 w-full rounded-xl border border-[#c8ded2] bg-[#f9fbfa] px-3.5 py-2.5 text-sm font-medium text-[#0f3d34] outline-none focus:border-[#145346] focus:bg-white"
                />
              </div>
            </div>
          )}

          {tab === "card" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#253b34]">
                  Debit / Credit Card Details
                </span>
                <span className="rounded-md bg-[#e3efe7] px-2 py-0.5 text-[11px] font-extrabold text-[#145346]">
                  {detectCardNetwork(cardNumber)}
                </span>
              </div>

              <input
                type="text"
                inputMode="numeric"
                value={cardNumber}
                onChange={(e) => setCardNumber(formatCardInput(e.target.value))}
                placeholder="Card Number"
                className="tabular-nums w-full rounded-xl border border-[#c8ded2] bg-[#f9fbfa] px-3.5 py-2.5 text-sm font-bold text-[#0f3d34] outline-none focus:border-[#145346] focus:bg-white"
              />

              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  inputMode="numeric"
                  value={cardExpiry}
                  onChange={(e) => setCardExpiry(formatExpiryInput(e.target.value))}
                  placeholder="MM/YY"
                  className="tabular-nums w-full rounded-xl border border-[#c8ded2] bg-[#f9fbfa] px-3.5 py-2.5 text-sm font-bold text-[#0f3d34] outline-none focus:border-[#145346] focus:bg-white"
                />
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  value={cardCvv}
                  onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, ""))}
                  placeholder="CVV"
                  className="tabular-nums w-full rounded-xl border border-[#c8ded2] bg-[#f9fbfa] px-3.5 py-2.5 text-sm font-bold text-[#0f3d34] outline-none focus:border-[#145346] focus:bg-white"
                />
              </div>

              <input
                type="text"
                value={cardName}
                onChange={(e) => setCardName(e.target.value)}
                placeholder="Cardholder Name"
                className="w-full rounded-xl border border-[#c8ded2] bg-[#f9fbfa] px-3.5 py-2.5 text-sm text-[#0f3d34] outline-none focus:border-[#145346] focus:bg-white"
              />
            </div>
          )}

          {tab === "netbanking" && (
            <div className="space-y-3">
              <div className="text-xs font-bold text-[#253b34]">
                Select Your Bank
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {BANKS.map((bank) => (
                  <button
                    key={bank}
                    type="button"
                    onClick={() => setSelectedBank(bank)}
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-xs font-bold transition cursor-pointer ${
                      selectedBank === bank
                        ? "border-[#145346] bg-[#e3efe7] text-[#0f3d34]"
                        : "border-[#d7e3dc] bg-white text-[#4b635b] hover:bg-[#f7faf8]"
                    }`}
                  >
                    <Building2 className="h-4 w-4 shrink-0 text-[#145346]" />
                    <span className="truncate">{bank}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {tab === "wallet" && (
            <div className="space-y-3">
              <div className="text-xs font-bold text-[#253b34]">
                Choose Mobile Wallet
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {WALLETS.map((wallet) => (
                  <button
                    key={wallet}
                    type="button"
                    onClick={() => setSelectedWallet(wallet)}
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-xs font-bold transition cursor-pointer ${
                      selectedWallet === wallet
                        ? "border-[#145346] bg-[#e3efe7] text-[#0f3d34]"
                        : "border-[#d7e3dc] bg-white text-[#4b635b] hover:bg-[#f7faf8]"
                    }`}
                  >
                    <Wallet className="h-4 w-4 shrink-0 text-[#145346]" />
                    <span>{wallet}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {validationError && (
            <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
              {validationError}
            </p>
          )}

          {/* Action Buttons: Simulate Complete or Simulate Failed */}
          <div className="space-y-2.5 pt-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => triggerOutcome("captured")}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#145346] px-5 py-3.5 text-sm font-extrabold text-white shadow-sm transition hover:bg-[#0f3d34] disabled:opacity-60 cursor-pointer"
            >
              {processingState === "processing-success" ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Authorizing Payment...
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4 text-[#f5b82e]" />
                  Pay {formatINR(order.amountPaise)} (Complete Payment)
                </>
              )}
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() => triggerOutcome("failed")}
              className="flex w-full items-center justify-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-2.5 text-xs font-bold text-rose-700 transition hover:bg-rose-100 disabled:opacity-60 cursor-pointer"
            >
              {processingState === "processing-fail" ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Simulating Failure...
                </>
              ) : (
                <>
                  <AlertTriangle className="h-3.5 w-3.5" />
                  Simulate Payment Failed
                </>
              )}
            </button>
          </div>

          <p className="flex items-center justify-center gap-1.5 text-[11px] text-[#5c736b]">
            <Lock className="h-3 w-3 text-[#145346]" />
            Demo Checkout Flow &bull; Switch to live Razorpay anytime via{" "}
            <code className="font-mono">.env.local</code>
          </p>
        </div>
      </div>
    </div>
  );
}
