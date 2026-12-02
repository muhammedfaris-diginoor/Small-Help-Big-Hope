import Link from "next/link";
import { ArrowLeft, Megaphone } from "lucide-react";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { getCampaignSummary } from "@/lib/db";
import { formatDisplayDate, formatINR } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function UpdatesPage() {
  const summary = await getCampaignSummary({ supporterLimit: 10, updateLimit: 100 });

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-bold text-[#145346] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Campaign
        </Link>

        <div className="mt-4 rounded-3xl border border-[#c8ded2] bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#eaf1ed] pb-5">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#e2ede7] text-[#145346]">
                <Megaphone className="h-6 w-6" />
              </div>
              <div>
                <h1 className="text-2xl font-extrabold text-[#0f3d34]">
                  Transparent Progress Updates
                </h1>
                <p className="text-sm text-[#4b635b]">
                  Milestones &amp; loan closure updates shared with our circle
                </p>
              </div>
            </div>

            <div className="rounded-2xl bg-[#f4f8f5] px-4 py-2.5 text-right">
              <div className="text-xs font-semibold text-[#4b635b]">
                Collected of {formatINR(summary.targetPaise)}
              </div>
              <div className="tabular-nums text-lg font-extrabold text-[#0f3d34]">
                {formatINR(summary.collectedPaise)} ({summary.percent}%)
              </div>
            </div>
          </div>

          <ol className="mt-6 space-y-5">
            {summary.updates.map((update) => (
              <li
                key={update.id}
                className="relative rounded-2xl border border-[#e5ede8] bg-[#fafcfb] p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-lg font-extrabold text-[#0f3d34]">
                    {update.title}
                  </h2>
                  <span className="rounded-full bg-[#e2ede7] px-3 py-1 text-xs font-bold text-[#145346]">
                    {formatDisplayDate(update.createdAt)}
                  </span>
                </div>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#253b34]">
                  {update.body}
                </p>
                {update.milestoneAmountPaise !== null &&
                update.milestoneAmountPaise > 0 ? (
                  <p className="mt-3 text-xs font-bold text-[#1d7a5c]">
                    Milestone Paid Towards Loan:{" "}
                    {formatINR(update.milestoneAmountPaise)}
                  </p>
                ) : null}
              </li>
            ))}
          </ol>
        </div>
      </main>

      <Footer />
    </div>
  );
}
