import { CAMPAIGN_COPY } from "@/lib/campaign-copy";

export function CampaignHero() {
  return (
    <section className="relative overflow-hidden rounded-3xl border border-[#d7e3dc] bg-white shadow-sm">
      <div className="relative h-64 w-full sm:h-80">
        <img
          src="/images/hero-hope.jpg"
          alt="Caring hands nurturing a glowing young sprout in morning sunlight, symbolizing Small Help, Big Hope"
          className="h-full w-full object-cover object-center"
        />
        {/* Soft left mist overlay so script text remains crisp across screen sizes */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#f8fbf9]/92 via-[#f8fbf9]/65 to-transparent sm:via-[#f8fbf9]/40" />

        <div className="absolute inset-0 flex flex-col justify-center px-6 py-6 sm:px-9">
          <div className="max-w-md">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#145346]/15 bg-white/80 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-[#145346] backdrop-blur-xs">
              Community Loan Closure Initiative
            </span>
            <h1 className="font-script mt-3 text-4xl font-bold leading-[1.06] text-[#0f2e25] drop-shadow-xs sm:text-5xl">
              {CAMPAIGN_COPY.heroHeadline}
            </h1>
            <div className="mt-2 flex items-center gap-2">
              <span className="h-0.5 w-28 rounded-full bg-gradient-to-r from-[#1d7a5c] to-[#f5b82e]" />
              <span aria-hidden="true" className="text-lg text-rose-500">
                ❤️
              </span>
            </div>
            <p className="font-script mt-3 text-xl font-semibold text-[#18382e] sm:text-2xl">
              {CAMPAIGN_COPY.heroSubtitle}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
