"use client";

import { CheckCircle2, Printer, X } from "lucide-react";
import { formatDisplayDateTime, formatINR } from "@/lib/format";

export interface VerifiedReceiptData {
  receiptNo: string;
  amountPaise: number;
  paymentId: string | null;
  orderId: string | null;
  paymentMethod: string;
  donorName: string;
  capturedAt: string;
}

interface ReceiptModalProps {
  receipt: VerifiedReceiptData | null;
  onClose: () => void;
}

export function ReceiptModal({ receipt, onClose }: ReceiptModalProps) {
  if (!receipt) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="receipt-modal-title"
    >
      <div className="print-only-receipt relative w-full max-w-md rounded-3xl border border-emerald-900/15 bg-white p-6 shadow-2xl sm:p-8">
        <button
          type="button"
          onClick={onClose}
          className="no-print absolute top-4 right-4 rounded-full p-2 text-[#52665e] transition hover:bg-emerald-900/5 hover:text-[#0f3d34] cursor-pointer"
          aria-label="Close receipt"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex flex-col items-center text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <h3
            id="receipt-modal-title"
            className="mt-4 text-2xl font-extrabold text-[#0f3d34]"
          >
            Thank You So Much! ❤️
          </h3>
          <p className="mt-1.5 text-sm text-[#52665e]">
            Your contribution brings us one step closer to closing the loan and
            starting fresh.
          </p>
        </div>

        <div className="mt-6 rounded-2xl border border-emerald-900/10 bg-[#f7faf8] p-4">
          <div className="text-center">
            <div className="text-xs font-semibold tracking-wider text-[#52665e] uppercase">
              Contribution Confirmed
            </div>
            <div className="tabular-nums mt-1 text-3xl font-extrabold text-[#0f3d34]">
              {formatINR(receipt.amountPaise)}
            </div>
          </div>

          <dl className="mt-4 space-y-2.5 border-t border-emerald-900/10 pt-4 text-xs sm:text-sm">
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[#52665e]">Receipt No.</dt>
              <dd className="font-bold text-[#182722]">{receipt.receiptNo}</dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[#52665e]">Supporter</dt>
              <dd className="font-semibold text-[#182722]">{receipt.donorName}</dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[#52665e]">Method</dt>
              <dd className="font-semibold text-[#182722]">
                {receipt.paymentMethod || "Razorpay"}
              </dd>
            </div>
            {receipt.paymentId ? (
              <div className="flex items-center justify-between gap-2">
                <dt className="text-[#52665e]">Razorpay Payment ID</dt>
                <dd className="font-mono text-xs font-semibold text-[#182722]">
                  {receipt.paymentId}
                </dd>
              </div>
            ) : null}
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[#52665e]">Date &amp; Time</dt>
              <dd className="font-medium text-[#182722]">
                {formatDisplayDateTime(receipt.capturedAt)}
              </dd>
            </div>
          </dl>
        </div>

        <div className="no-print mt-6 flex flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-emerald-900/15 bg-white px-4 py-2.5 text-sm font-bold text-[#0f3d34] transition hover:bg-emerald-50 cursor-pointer"
          >
            <Printer className="h-4 w-4" />
            Print / Save Receipt
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex flex-1 items-center justify-center rounded-xl bg-[#145346] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#0f3d34] cursor-pointer"
          >
            Back to Campaign
          </button>
        </div>
      </div>
    </div>
  );
}
