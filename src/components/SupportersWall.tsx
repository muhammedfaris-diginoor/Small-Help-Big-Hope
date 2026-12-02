import { HeartHandshake, Sparkles } from "lucide-react";
import type { PublicSupporter } from "@/lib/db";
import { formatDisplayDate, formatINR } from "@/lib/format";

interface SupportersWallProps {
  supporters: PublicSupporter[];
  supporterCount: number;
}

export function SupportersWall({
  supporters,
  supporterCount,
}: SupportersWallProps) {
  return (
    <section
      id="thank-you"
      className="rounded-3xl border border-emerald-950/10 bg-white p-6 shadow-sm sm:p-8"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#fef3c7] text-[#b45309]">
            <HeartHandshake className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-xl font-extrabold text-[#0f3d34]">
              Thank You &amp; Recent Supporters
            </h2>
            <p className="text-xs text-[#52665e]">
              Every verified contribution is transparently reflected here
            </p>
          </div>
        </div>
        <span className="rounded-full bg-[#e3efe7] px-3 py-1 text-xs font-bold text-[#145346]">
          {supporterCount} {supporterCount === 1 ? "Supporter" : "Supporters"}
        </span>
      </div>

      {supporters.length === 0 ? (
        <div className="mt-5 rounded-2xl border border-dashed border-emerald-900/15 bg-[#f7faf8] p-6 text-center">
          <Sparkles className="mx-auto h-6 w-6 text-[#1d6f5b]" />
          <p className="mt-2 text-sm font-semibold text-[#0f3d34]">
            Be the first from our circle to leave a contribution or kind wish.
          </p>
          <p className="mt-1 text-xs text-[#52665e]">
            Every little help makes a big difference — thank you for visiting.
          </p>
        </div>
      ) : (
        <ul className="mt-5 divide-y divide-emerald-900/10">
          {supporters.map((supporter) => (
            <li
              key={supporter.id}
              className="flex flex-col justify-between gap-2 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-[#182722]">
                    {supporter.displayName}
                  </span>
                  <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-[#145346]">
                    {supporter.source === "offline"
                      ? supporter.paymentMethod || "Direct"
                      : supporter.paymentMethod || "Razorpay"}
                  </span>
                </div>
                {supporter.message ? (
                  <p className="mt-1 text-sm text-[#42574f]">
                    “{supporter.message}”
                  </p>
                ) : null}
              </div>

              <div className="shrink-0 text-left sm:text-right">
                <div className="tabular-nums text-base font-extrabold text-[#145346]">
                  {formatINR(supporter.amountPaise)}
                </div>
                <div className="text-[11px] text-[#52665e]">
                  {formatDisplayDate(supporter.capturedAt)}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
