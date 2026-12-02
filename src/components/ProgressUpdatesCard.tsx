import Link from "next/link";
import { ArrowRight, Megaphone } from "lucide-react";
import type { ProgressUpdate } from "@/lib/db";
import { formatDisplayDate } from "@/lib/format";

interface ProgressUpdatesCardProps {
  updates: ProgressUpdate[];
}

export function ProgressUpdatesCard({ updates }: ProgressUpdatesCardProps) {
  const preview = updates.slice(0, 3);

  return (
    <section className="rounded-3xl border border-emerald-950/10 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex items-center gap-2.5">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#e3efe7] text-[#145346]">
          <Megaphone className="h-4 w-4" />
        </div>
        <h3 className="text-lg font-extrabold text-[#0f3d34]">
          Progress Updates
        </h3>
      </div>

      <div className="mt-4 space-y-3.5">
        {preview.map((update) => (
          <div
            key={update.id}
            className="rounded-2xl border border-emerald-900/10 bg-[#f8fbf9] p-3.5"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-500" />
                <span className="text-sm font-bold text-[#182722]">
                  {update.title}
                </span>
              </div>
              <span className="shrink-0 text-[11px] font-medium text-[#52665e]">
                {formatDisplayDate(update.createdAt)}
              </span>
            </div>
            <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#42574f]">
              {update.body}
            </p>
          </div>
        ))}
      </div>

      <Link
        href="/updates"
        className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-emerald-900/10 bg-[#f4f8f5] px-4 py-2.5 text-xs font-bold text-[#145346] transition hover:bg-[#e3efe7]"
      >
        View All Updates
        <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </section>
  );
}
