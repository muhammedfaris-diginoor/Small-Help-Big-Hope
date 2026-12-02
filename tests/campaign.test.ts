import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import {
  addProgressUpdate,
  closeDbForTests,
  createPendingContribution,
  getCampaignSummary,
  markContributionCaptured,
  markContributionFailed,
  recordOfflineContribution,
  recordWebhookEventOnce,
} from "../src/lib/db.ts";
import {
  calculateProgressPercent,
  formatINR,
  formatINRFromRupees,
} from "../src/lib/format.ts";
import {
  verifyCheckoutSignature,
  verifyWebhookSignature,
} from "../src/lib/razorpay.ts";

function makeTempDbPath(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "shbh-test-"));
  return path.join(dir, "test.db");
}

test("formats 40 lakhs and Indian currency values properly", () => {
  assert.equal(formatINRFromRupees(4000000), "₹40,00,000");
  assert.equal(formatINR(400000000), "₹40,00,000");
  assert.equal(formatINRFromRupees(175000), "₹1,75,000");
  assert.equal(formatINR(50000), "₹500");
  assert.equal(calculateProgressPercent(100000000, 400000000), 25);
  assert.equal(calculateProgressPercent(500000000, 400000000), 100);
});

test("verifies Razorpay checkout and webhook HMAC-SHA256 signatures", () => {
  const secret = "rzp_test_secret_12345";
  const orderId = "order_Test123";
  const paymentId = "pay_Test456";
  const validSig = crypto
    .createHmac("sha256", secret)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");

  assert.equal(
    verifyCheckoutSignature({
      orderId,
      paymentId,
      signature: validSig,
      secret,
    }),
    true
  );

  assert.equal(
    verifyCheckoutSignature({
      orderId,
      paymentId: "pay_Tampered",
      signature: validSig,
      secret,
    }),
    false
  );

  const webhookSecret = "whsec_test_999";
  const rawBody = JSON.stringify({ event: "payment.captured" });
  const webhookSig = crypto
    .createHmac("sha256", webhookSecret)
    .update(rawBody)
    .digest("hex");

  assert.equal(
    verifyWebhookSignature({
      rawBody,
      signature: webhookSig,
      webhookSecret,
    }),
    true
  );
  assert.equal(
    verifyWebhookSignature({
      rawBody: rawBody + " ",
      signature: webhookSig,
      webhookSecret,
    }),
    false
  );
});

test("tracks contributions idempotently toward ₹40,00,000 target", async () => {
  const dbPath = makeTempDbPath();

  try {
    const initial = await getCampaignSummary({ dbPath });
    assert.equal(initial.targetPaise, 400000000);
    assert.equal(initial.collectedPaise, 0);
    assert.equal(initial.remainingPaise, 400000000);
    assert.equal(initial.supporterCount, 0);
    assert.equal(initial.updates.length, 1);

    // Pending order does not increase collected amount
    await createPendingContribution(
      {
        razorpayOrderId: "order_abc",
        amountPaise: 500000, // ₹5,000
        donorName: "Asha",
        message: "Wishing you strength!",
        isAnonymous: false,
      },
      dbPath
    );

    const afterOrder = await getCampaignSummary({ dbPath });
    assert.equal(afterOrder.collectedPaise, 0);
    assert.equal(afterOrder.supporterCount, 0);

    // Capture payment once
    const firstCapture = await markContributionCaptured(
      {
        razorpayOrderId: "order_abc",
        razorpayPaymentId: "pay_xyz",
        paymentMethod: "UPI",
      },
      dbPath
    );
    assert.equal(firstCapture.alreadyCaptured, false);
    assert.equal(firstCapture.contribution?.status, "captured");

    // Re-capturing via webhook must be idempotent
    const secondCapture = await markContributionCaptured(
      {
        razorpayOrderId: "order_abc",
        razorpayPaymentId: "pay_xyz",
        paymentMethod: "UPI",
      },
      dbPath
    );
    assert.equal(secondCapture.alreadyCaptured, true);

    // Anonymous order + capture
    await createPendingContribution(
      {
        razorpayOrderId: "order_anon",
        amountPaise: 100000, // ₹1,000
        donorName: "Hidden Name",
        isAnonymous: true,
      },
      dbPath
    );
    await markContributionCaptured(
      {
        razorpayOrderId: "order_anon",
        razorpayPaymentId: "pay_anon",
        paymentMethod: "CARD",
      },
      dbPath
    );

    // Failed order should not affect total
    await createPendingContribution(
      {
        razorpayOrderId: "order_fail",
        amountPaise: 200000,
      },
      dbPath
    );
    await markContributionFailed("order_fail", "pay_fail", dbPath);

    // Offline contribution + progress update
    await recordOfflineContribution(
      {
        amountPaise: 400000, // ₹4,000
        donorName: "Rahul",
        paymentMethod: "Direct Bank",
      },
      dbPath
    );
    await addProgressUpdate(
      {
        title: "First Milestone",
        body: "Collected first ₹10,000!",
        milestoneAmountPaise: 1000000,
      },
      dbPath
    );

    // Webhook event idempotency
    assert.equal(await recordWebhookEventOnce("evt_1", "payment.captured", "{}", dbPath), true);
    assert.equal(await recordWebhookEventOnce("evt_1", "payment.captured", "{}", dbPath), false);

    const finalSummary = await getCampaignSummary({ dbPath });
    assert.equal(finalSummary.collectedPaise, 1000000); // ₹10,000
    assert.equal(finalSummary.remainingPaise, 399000000);
    assert.equal(finalSummary.supporterCount, 3);
    assert.equal(finalSummary.updates.length, 2);

    const anonEntry = finalSummary.recentSupporters.find(
      (s) => s.amountPaise === 100000
    );
    assert.equal(anonEntry?.displayName, "Kind Well-Wisher");
  } finally {
    await closeDbForTests(dbPath);
    fs.rmSync(path.dirname(dbPath), { recursive: true, force: true });
  }
});
