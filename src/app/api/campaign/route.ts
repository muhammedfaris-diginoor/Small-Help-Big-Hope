import { NextResponse } from "next/server";
import { getCampaignSummary } from "@/lib/db";
import { isRazorpayConfigured, getEnvConfig } from "@/lib/env";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const summary = await getCampaignSummary();
    const env = getEnvConfig();
    return NextResponse.json({
      ...summary,
      razorpayConfigured: isRazorpayConfigured(),
      razorpayKeyId: isRazorpayConfigured() ? env.razorpayKeyId : null,
    });
  } catch (error) {
    console.error("Failed to load campaign summary:", error);
    return NextResponse.json(
      { error: "Unable to load campaign details right now." },
      { status: 500 }
    );
  }
}
