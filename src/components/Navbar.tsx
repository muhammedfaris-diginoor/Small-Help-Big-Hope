"use client";

import Link from "next/link";
import { useState } from "react";
import { FileText, Heart, Home, Share2, ShieldCheck, Check } from "lucide-react";
import { CAMPAIGN_COPY } from "@/lib/campaign-copy";

export function Navbar() {
  const [copied, setCopied] = useState(false);

  async function handleShareClick() {
    const shareUrl = window.location.href;
    const shareText =
      "Small Help, Big Hope — A little help from our circle can make a big difference.";

    if (navigator.share) {
      try {
        await navigator.share({
          title: CAMPAIGN_COPY.brandTitle,
          text: shareText,
          url: shareUrl,
        });
        return;
      } catch {
        // Fallback to clipboard copy if share sheet dismissed
      }
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Ignore clipboard errors in restricted contexts
    }
  }

  return (
    <header className="no-print sticky top-0 z-30 border-b border-emerald-900/10 bg-[#f7faf8]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-3 group">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#1d7a64] to-[#0f3d34] text-white shadow-sm transition-transform group-hover:scale-105">
            <Heart className="h-5 w-5 fill-white/90" />
          </div>
          <div className="leading-tight">
            <div className="text-base font-extrabold tracking-tight text-[#0f3d34] sm:text-lg whitespace-nowrap">
              {CAMPAIGN_COPY.brandTitle}
            </div>
            <div className="font-script text-sm font-semibold text-[#1d6f5b] sm:text-base whitespace-nowrap">
              {CAMPAIGN_COPY.brandTagline} ❤️
            </div>
          </div>
        </Link>

        <nav className="flex items-center gap-1 sm:gap-2">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold text-[#182722] transition hover:bg-emerald-900/5 whitespace-nowrap"
          >
            <Home className="h-4 w-4 text-[#145346]" />
            <span className="hidden sm:inline">Home</span>
          </Link>
          <Link
            href="/updates"
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold text-[#182722] transition hover:bg-emerald-900/5 whitespace-nowrap"
          >
            <FileText className="h-4 w-4 text-[#145346]" />
            <span className="hidden sm:inline">Updates</span>
          </Link>
          <Link
            href="/#thank-you"
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold text-[#182722] transition hover:bg-emerald-900/5 whitespace-nowrap"
          >
            <Heart className="h-4 w-4 text-[#145346]" />
            <span className="hidden sm:inline">Thank You</span>
          </Link>
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold text-[#52665e] transition hover:bg-emerald-900/5 hover:text-[#0f3d34]"
            title="Organizer Console"
          >
            <ShieldCheck className="h-4 w-4" />
            <span className="hidden md:inline">Organizer</span>
          </Link>
          <button
            type="button"
            onClick={handleShareClick}
            className="inline-flex items-center gap-1.5 rounded-full border border-emerald-900/15 bg-white px-3.5 py-1.5 text-sm font-semibold text-[#0f3d34] shadow-xs transition hover:border-emerald-900/30 hover:bg-emerald-50 cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-emerald-600" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Share2 className="h-4 w-4 text-[#145346]" />
                <span>Share</span>
              </>
            )}
          </button>
        </nav>
      </div>
    </header>
  );
}
