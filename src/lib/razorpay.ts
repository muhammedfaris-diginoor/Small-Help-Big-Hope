import crypto from "node:crypto";
import Razorpay from "razorpay";
import { getEnvConfig, isRazorpayConfigured } from "./env.ts";

let cachedClient: Razorpay | null = null;
let cachedKeyId = "";

export function getRazorpayClient(): Razorpay {
  const { razorpayKeyId, razorpayKeySecret } = getEnvConfig();
  if (!isRazorpayConfigured()) {
    throw new Error(
      "Razorpay API keys are not configured. Set NEXT_PUBLIC_RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in .env.local."
    );
  }
  if (!cachedClient || cachedKeyId !== razorpayKeyId) {
    cachedClient = new Razorpay({
      key_id: razorpayKeyId,
      key_secret: razorpayKeySecret,
    });
    cachedKeyId = razorpayKeyId;
  }
  return cachedClient;
}

export function timingSafeHexEquals(expectedHex: string, actualHex: string): boolean {
  if (!expectedHex || !actualHex) return false;
  const cleanExpected = expectedHex.trim().toLowerCase();
  const cleanActual = actualHex.trim().toLowerCase();
  if (cleanExpected.length !== cleanActual.length) return false;
  const expectedBuf = Buffer.from(cleanExpected, "utf8");
  const actualBuf = Buffer.from(cleanActual, "utf8");
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

export function verifyCheckoutSignature(params: {
  orderId: string;
  paymentId: string;
  signature: string;
  secret?: string;
}): boolean {
  const keySecret = params.secret ?? getEnvConfig().razorpayKeySecret;
  if (!keySecret || !params.orderId || !params.paymentId || !params.signature) {
    return false;
  }
  const payload = `${params.orderId}|${params.paymentId}`;
  const expected = crypto
    .createHmac("sha256", keySecret)
    .update(payload)
    .digest("hex");
  return timingSafeHexEquals(expected, params.signature);
}

export function verifyWebhookSignature(params: {
  rawBody: string;
  signature: string;
  webhookSecret?: string;
}): boolean {
  const secret = params.webhookSecret ?? getEnvConfig().razorpayWebhookSecret;
  if (!secret || !params.rawBody || !params.signature) {
    return false;
  }
  const expected = crypto
    .createHmac("sha256", secret)
    .update(params.rawBody)
    .digest("hex");
  return timingSafeHexEquals(expected, params.signature);
}
