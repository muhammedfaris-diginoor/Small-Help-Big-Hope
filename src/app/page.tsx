import { CampaignClientShell } from "@/components/CampaignClientShell";
import { getCampaignSummary } from "@/lib/db";
import { isRazorpayConfigured } from "@/lib/env";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const summary = getCampaignSummary();
  const razorpayConfigured = isRazorpayConfigured();

  return (
    <CampaignClientShell
      initialSummary={summary}
      razorpayConfigured={razorpayConfigured}
    />
  );
}
