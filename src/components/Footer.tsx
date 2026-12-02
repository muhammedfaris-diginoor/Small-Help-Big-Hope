import Link from "next/link";
import { CAMPAIGN_COPY } from "@/lib/campaign-copy";

export function Footer() {
  return (
    <footer className="no-print mt-12 border-t border-emerald-900/10 bg-[#e6ede8]">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-bold text-[#0f3d34]">
              {CAMPAIGN_COPY.brandTitle}
            </p>
            <p className="mt-1 text-xs text-[#52665e]">
              {CAMPAIGN_COPY.footerClosing}
            </p>
          </div>
          <p className="font-script text-xl font-bold text-[#145346]">
            {CAMPAIGN_COPY.footerTagline} ❤️
          </p>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-emerald-900/10 pt-5 text-xs text-[#52665e]">
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/updates" className="hover:text-[#0f3d34] hover:underline">
              Progress Updates
            </Link>
            <Link href="/contact" className="hover:text-[#0f3d34] hover:underline">
              Contact
            </Link>
            <Link href="/legal/privacy" className="hover:text-[#0f3d34] hover:underline">
              Privacy Policy
            </Link>
            <Link href="/legal/terms" className="hover:text-[#0f3d34] hover:underline">
              Terms &amp; Conditions
            </Link>
            <Link
              href="/legal/refund-policy"
              className="hover:text-[#0f3d34] hover:underline"
            >
              Contribution &amp; Refund Policy
            </Link>
          </div>
          <span>Payments secured by Razorpay (UPI · Cards · Netbanking)</span>
        </div>
      </div>
    </footer>
  );
}
