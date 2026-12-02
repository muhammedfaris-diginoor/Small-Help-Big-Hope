import path from "node:path";

export function getEnvConfig() {
  const targetInrRaw = Number(process.env.CAMPAIGN_TARGET_INR ?? "4000000");
  const targetInr =
    Number.isFinite(targetInrRaw) && targetInrRaw > 0 ? targetInrRaw : 4000000;

  const dbPath = process.env.DATABASE_PATH?.trim() || "./data/campaign.db";
  const resolvedDbPath = path.isAbsolute(dbPath)
    ? dbPath
    : path.resolve(process.cwd(), dbPath);

  return {
    razorpayKeyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID?.trim() || "",
    razorpayKeySecret: process.env.RAZORPAY_KEY_SECRET?.trim() || "",
    razorpayWebhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET?.trim() || "",
    adminPassword: process.env.ADMIN_PASSWORD?.trim() || "",
    adminSessionSecret:
      process.env.ADMIN_SESSION_SECRET?.trim() ||
      process.env.ADMIN_PASSWORD?.trim() ||
      "local-dev-session-secret",
    targetInr,
    targetPaise: Math.round(targetInr * 100),
    dbPath: resolvedDbPath,
    organizerName:
      process.env.NEXT_PUBLIC_ORGANIZER_NAME?.trim() ||
      "Small Help, Big Hope Initiative",
    organizerEmail:
      process.env.NEXT_PUBLIC_ORGANIZER_EMAIL?.trim() ||
      "support@smallhelpbighope.example",
    organizerCity:
      process.env.NEXT_PUBLIC_ORGANIZER_CITY?.trim() || "Kerala, India",
  };
}

export function isRazorpayConfigured(): boolean {
  const { razorpayKeyId, razorpayKeySecret } = getEnvConfig();
  return (
    Boolean(razorpayKeyId) &&
    Boolean(razorpayKeySecret) &&
    !razorpayKeyId.includes("your_key_id") &&
    !razorpayKeySecret.includes("your_razorpay_key_secret")
  );
}
