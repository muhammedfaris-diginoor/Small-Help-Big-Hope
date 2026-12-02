"use client";

import { AlertCircle, RefreshCw, X } from "lucide-react";
import { formatDisplayDateTime, formatINR } from "@/lib/format";
import type { FailedPaymentData } from "./DemoCheckoutModal";

interface PaymentFailedModalProps {
  failure: FailedPaymentData | null;
  onRetry: () => void;
  onClose: () => void;
}

export function PaymentFailedModal({
  failure,
  onRetry,
  onClose,
}: PaymentFailedModalProps) {
  if (!failure) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="failed-modal-title"
    >
      <div className="relative w-full max-w-md rounded-3xl border border-rose-200 bg-white p-6 shadow-2xl sm:p-8">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 rounded-full p-2 text-[#52665e] transition hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
          aria-label="Close failed payment modal"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex flex-col items-center text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-rose-100 text-rose-600">
            <AlertCircle className="h-8 w-8" />
          </div>
          <h3
            id="failed-modal-title"
            className="mt-4 text-2xl font-extrabold text-[#1f2937]"
          >
            Payment Could Not Be Completed
          </h3>
          <p className="mt-1.5 text-sm text-[#52665e]">
            Don&apos;t worry &mdash;{" "}
            <span className="font-semibold text-[#182722]">
              no money was debited
            </span>{" "}
            from your account.
          </p>
        </div>

        <div className="mt-5 rounded-2xl border border-rose-200/80 bg-rose-50/70 p-4 text-xs sm:text-sm space-y-2.5">
          <div className="rounded-xl bg-white/90 px-3 py-2 text-xs font-medium text-rose-800">
            {failure.reason}
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <span className="text-[#52665e]">Attempted Amount</span>
            <span className="tabular-nums font-extrabold text-[#182722]">
              {formatINR(failure.amountPaise)}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#52665e]">Method</span>
            <span className="font-semibold text-[#182722]">
              {failure.paymentMethod}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#52665e]">Attempt ID</span>
            <span className="font-mono text-xs text-[#182722]">
              {failure.attemptId}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#52665e]">Time</span>
            <span className="text-[#182722]">
              {formatDisplayDateTime(failure.failedAt)}
            </span>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#f5b82e] px-4 py-2.5 text-sm font-extrabold text-[#132620] transition hover:bg-[#e5a619] cursor-pointer"
          >
            <RefreshCw className="h-4 w-4" />
            Retry / Switch Method
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex flex-1 items-center justify-center rounded-xl border border-[#d7e3dc] bg-white px-4 py-2.5 text-sm font-bold text-[#182722] transition hover:bg-[#f4f8f5] cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
