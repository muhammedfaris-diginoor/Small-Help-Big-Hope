"use client";

import { useState } from "react";
import {
  Check,
  Copy,
  Handshake,
  MessageCircle,
  Send,
  Share2,
  Sprout,
} from "lucide-react";
import { CAMPAIGN_COPY } from "@/lib/campaign-copy";

export function StorySection() {
  const [copied, setCopied] = useState(false);

  function getShareUrl() {
    if (typeof window === "undefined") return "";
    return window.location.href;
  }

  function handleWhatsAppShare() {
    const url = getShareUrl();
    const text = encodeURIComponent(
      `${CAMPAIGN_COPY.brandTitle} — ${CAMPAIGN_COPY.heroSubtitle}\n\nSupport or share this transparent bank loan closure initiative: ${url}`
    );
    window.open(`https://wa.me/?text=${text}`, "_blank", "noopener,noreferrer");
  }

  function handleTelegramShare() {
    const url = encodeURIComponent(getShareUrl());
    const text = encodeURIComponent(
      `${CAMPAIGN_COPY.brandTitle} — ${CAMPAIGN_COPY.heroSubtitle}`
    );
    window.open(
      `https://t.me/share/url?url=${url}&text=${text}`,
      "_blank",
      "noopener,noreferrer"
    );
  }

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(getShareUrl());
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Ignore clipboard failures
    }
  }

  async function handleNativeShare() {
    if (navigator.share) {
      try {
        await navigator.share({
          title: CAMPAIGN_COPY.brandTitle,
          text: CAMPAIGN_COPY.heroSubtitle,
          url: getShareUrl(),
        });
        return;
      } catch {
        // Fallback to copy
      }
    }
    await handleCopyLink();
  }

  return (
    <div className="space-y-6">
      {/* My Story Card */}
      <article className="rounded-3xl border border-emerald-950/10 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#dff2e7] text-[#145346]">
            <Sprout className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-xl font-extrabold tracking-tight text-[#0f3d34] sm:text-2xl">
              {CAMPAIGN_COPY.storyHeading}
            </h2>
            <p className="mt-0.5 text-sm font-medium text-[#52665e]">
              {CAMPAIGN_COPY.brandTitle}
            </p>
          </div>
        </div>

        <div className="mt-5 space-y-4 text-[15.5px] leading-relaxed text-[#22352e] sm:text-base">
          {CAMPAIGN_COPY.storyParagraphs.map((paragraph, index) => (
            <p key={index}>
              {paragraph}
              {index === CAMPAIGN_COPY.storyParagraphs.length - 1 ? " ❤️" : ""}
            </p>
          ))}
        </div>
      </article>

      {/* Your Support Matters Card */}
      <section className="rounded-3xl border border-emerald-900/10 bg-[#e3efe7] p-6 shadow-xs sm:p-7">
        <div className="flex items-start gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#145346] text-white">
            <Handshake className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-lg font-extrabold text-[#0f3d34]">
              {CAMPAIGN_COPY.supportHeading}
            </h3>
            <p className="mt-2 text-[15px] leading-relaxed text-[#243b33]">
              {CAMPAIGN_COPY.supportBody} 😊
            </p>
          </div>
        </div>
      </section>

      {/* Deep Emerald Closing Ribbon */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#0f3d34] via-[#145346] to-[#0f3d34] px-6 py-6 text-center text-white shadow-md">
        <p className="font-script text-2xl font-bold tracking-wide text-[#f9e8b8] sm:text-3xl">
          {CAMPAIGN_COPY.closingBannerTitle}
        </p>
        <p className="mt-1 text-sm font-medium text-emerald-100/95 sm:text-base">
          {CAMPAIGN_COPY.closingBannerSubtitle} ❤️
        </p>
      </section>

      {/* Share Bar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-950/10 bg-white px-5 py-4 shadow-xs">
        <span className="text-sm font-bold text-[#0f3d34]">
          Share this campaign within your circle:
        </span>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleWhatsAppShare}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#25D366] px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:brightness-95 cursor-pointer"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            WhatsApp
          </button>
          <button
            type="button"
            onClick={handleTelegramShare}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#229ED9] px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:brightness-95 cursor-pointer"
          >
            <Send className="h-3.5 w-3.5" />
            Telegram
          </button>
          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex items-center gap-1.5 rounded-full border border-emerald-900/15 bg-[#f4f8f5] px-3.5 py-2 text-xs font-bold text-[#0f3d34] transition hover:bg-emerald-100/70 cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                Link Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy Link
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleNativeShare}
            className="inline-flex items-center gap-1.5 rounded-full border border-emerald-900/15 bg-white px-3 py-2 text-xs font-bold text-[#0f3d34] transition hover:bg-emerald-50 cursor-pointer"
            aria-label="More share options"
          >
            <Share2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
