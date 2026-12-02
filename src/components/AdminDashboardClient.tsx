"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Lock,
  LogOut,
  Megaphone,
  PlusCircle,
} from "lucide-react";
import type { CampaignSummary, ContributionRecord } from "@/lib/db";
import { formatDisplayDateTime, formatINR } from "@/lib/format";

export function AdminDashboardClient({
  initialAuthenticated,
  initialSummary,
  initialContributions,
}: {
  initialAuthenticated: boolean;
  initialSummary: CampaignSummary | null;
  initialContributions: ContributionRecord[];
}) {
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginLoading, setLoginLoading] = useState(false);

  const [summary, setSummary] = useState<CampaignSummary | null>(initialSummary);
  const [contributions, setContributions] =
    useState<ContributionRecord[]>(initialContributions);

  // Update form
  const [updateTitle, setUpdateTitle] = useState("");
  const [updateBody, setUpdateBody] = useState("");
  const [milestoneInr, setMilestoneInr] = useState("");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Offline contribution form
  const [offlineName, setOfflineName] = useState("");
  const [offlineAmount, setOfflineAmount] = useState("");
  const [offlineMethod, setOfflineMethod] = useState("Direct Bank / UPI");
  const [offlineMessage, setOfflineMessage] = useState("");
  const [offlineAnonymous, setOfflineAnonymous] = useState(false);

  async function refreshDashboard() {
    const res = await fetch("/api/admin");
    if (res.ok) {
      const data = await res.json();
      setSummary(data.summary);
      setContributions(data.contributions);
    }
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginError(null);
    setLoginLoading(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Sign-in failed.");
      }
      setAuthenticated(true);
      setPassword("");
      await refreshDashboard();
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : "Sign-in failed.");
    } finally {
      setLoginLoading(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/admin/login", { method: "DELETE" });
    setAuthenticated(false);
    setSummary(null);
    setContributions([]);
  }

  async function handlePostUpdate(e: React.FormEvent) {
    e.preventDefault();
    setActionError(null);
    setStatusMsg(null);
    setSubmitting(true);
    try {
      const milestoneNum =
        milestoneInr.trim() === "" ? null : Number(milestoneInr);
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "add_update",
          title: updateTitle,
          body: updateBody,
          milestoneAmountInr: milestoneNum,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not post update.");
      setSummary(data.summary);
      setUpdateTitle("");
      setUpdateBody("");
      setMilestoneInr("");
      setStatusMsg("Progress update published.");
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAddOffline(e: React.FormEvent) {
    e.preventDefault();
    setActionError(null);
    setStatusMsg(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "add_offline_contribution",
          amountInr: Number(offlineAmount),
          donorName: offlineName,
          paymentMethod: offlineMethod,
          message: offlineMessage,
          isAnonymous: offlineAnonymous,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not record entry.");
      setOfflineName("");
      setOfflineAmount("");
      setOfflineMessage("");
      setOfflineAnonymous(false);
      setStatusMsg("Direct contribution recorded.");
      await refreshDashboard();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed.");
    } finally {
      setSubmitting(false);
    }
  }

  if (!authenticated) {
    return (
      <div className="mx-auto max-w-md py-12">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-bold text-[#145346] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Campaign
        </Link>

        <form
          onSubmit={handleLogin}
          className="mt-4 rounded-3xl border border-[#c8ded2] bg-white p-8 shadow-sm space-y-4"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#145346] text-white">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-[#0f3d34]">
                Organizer Console
              </h1>
              <p className="text-xs text-[#4b635b]">
                Sign in with your ADMIN_PASSWORD
              </p>
            </div>
          </div>

          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter organizer password"
            required
            className="w-full rounded-xl border border-[#c8ded2] bg-[#f9fbfa] px-4 py-2.5 text-sm outline-none focus:border-[#145346]"
          />

          {loginError && (
            <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
              {loginError}
            </p>
          )}

          <button
            type="submit"
            disabled={loginLoading}
            className="w-full rounded-xl bg-[#145346] py-2.5 text-sm font-bold text-white hover:bg-[#0f3d34] disabled:opacity-60"
          >
            {loginLoading ? "Signing in..." : "Sign In"}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#145346] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Public Campaign
          </Link>
          <h1 className="mt-1 text-2xl font-extrabold text-[#0f3d34]">
            Organizer Transparency Console
          </h1>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#c8ded2] bg-white px-4 py-2 text-xs font-bold text-[#0f3d34] hover:bg-[#eef3f0]"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
      </div>

      {summary && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
          <div className="rounded-2xl border border-[#d7e3dc] bg-white p-4">
            <div className="text-xs font-semibold text-[#4b635b]">Target</div>
            <div className="tabular-nums mt-1 text-xl font-extrabold text-[#0f3d34]">
              {formatINR(summary.targetPaise)}
            </div>
          </div>
          <div className="rounded-2xl border border-[#d7e3dc] bg-white p-4">
            <div className="text-xs font-semibold text-[#4b635b]">Collected</div>
            <div className="tabular-nums mt-1 text-xl font-extrabold text-[#1d7a5c]">
              {formatINR(summary.collectedPaise)}
            </div>
          </div>
          <div className="rounded-2xl border border-[#d7e3dc] bg-white p-4">
            <div className="text-xs font-semibold text-[#4b635b]">Remaining</div>
            <div className="tabular-nums mt-1 text-xl font-extrabold text-[#0f3d34]">
              {formatINR(summary.remainingPaise)}
            </div>
          </div>
          <div className="rounded-2xl border border-[#d7e3dc] bg-white p-4">
            <div className="text-xs font-semibold text-[#4b635b]">
              Verified Supporters
            </div>
            <div className="tabular-nums mt-1 text-xl font-extrabold text-[#0f3d34]">
              {summary.supporterCount} ({summary.percent}%)
            </div>
          </div>
        </div>
      )}

      {statusMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
          <CheckCircle2 className="h-4 w-4" />
          {statusMsg}
        </div>
      )}
      {actionError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-800">
          {actionError}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Publish Progress Update */}
        <form
          onSubmit={handlePostUpdate}
          className="rounded-3xl border border-[#d7e3dc] bg-white p-6 space-y-3"
        >
          <div className="flex items-center gap-2 text-lg font-extrabold text-[#0f3d34]">
            <Megaphone className="h-5 w-5 text-[#1d7a5c]" />
            Post Progress Update
          </div>
          <input
            type="text"
            value={updateTitle}
            onChange={(e) => setUpdateTitle(e.target.value)}
            placeholder="Title (e.g., First Bank Installment Paid)"
            required
            className="w-full rounded-xl border border-[#d7e3dc] bg-[#f9fbfa] px-3.5 py-2 text-sm outline-none focus:border-[#145346]"
          />
          <textarea
            value={updateBody}
            onChange={(e) => setUpdateBody(e.target.value)}
            placeholder="Share transparent details with supporters..."
            rows={3}
            required
            className="w-full rounded-xl border border-[#d7e3dc] bg-[#f9fbfa] px-3.5 py-2 text-sm outline-none focus:border-[#145346]"
          />
          <input
            type="number"
            min="0"
            value={milestoneInr}
            onChange={(e) => setMilestoneInr(e.target.value)}
            placeholder="Optional milestone amount paid to bank (INR)"
            className="w-full rounded-xl border border-[#d7e3dc] bg-[#f9fbfa] px-3.5 py-2 text-sm outline-none focus:border-[#145346]"
          />
          <button
            type="submit"
            disabled={submitting}
            className="rounded-xl bg-[#145346] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#0f3d34] disabled:opacity-60"
          >
            Publish Update
          </button>
        </form>

        {/* Record Direct/Offline Contribution */}
        <form
          onSubmit={handleAddOffline}
          className="rounded-3xl border border-[#d7e3dc] bg-white p-6 space-y-3"
        >
          <div className="flex items-center gap-2 text-lg font-extrabold text-[#0f3d34]">
            <PlusCircle className="h-5 w-5 text-[#f5b82e]" />
            Log Direct / Offline Contribution
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              type="text"
              value={offlineName}
              onChange={(e) => setOfflineName(e.target.value)}
              placeholder="Supporter Name"
              required
              className="w-full rounded-xl border border-[#d7e3dc] bg-[#f9fbfa] px-3.5 py-2 text-sm outline-none focus:border-[#145346]"
            />
            <input
              type="number"
              min="1"
              value={offlineAmount}
              onChange={(e) => setOfflineAmount(e.target.value)}
              placeholder="Amount (INR)"
              required
              className="w-full rounded-xl border border-[#d7e3dc] bg-[#f9fbfa] px-3.5 py-2 text-sm outline-none focus:border-[#145346]"
            />
          </div>
          <input
            type="text"
            value={offlineMethod}
            onChange={(e) => setOfflineMethod(e.target.value)}
            placeholder="Method (e.g., Direct Bank / GPay)"
            className="w-full rounded-xl border border-[#d7e3dc] bg-[#f9fbfa] px-3.5 py-2 text-sm outline-none focus:border-[#145346]"
          />
          <input
            type="text"
            value={offlineMessage}
            onChange={(e) => setOfflineMessage(e.target.value)}
            placeholder="Optional note"
            className="w-full rounded-xl border border-[#d7e3dc] bg-[#f9fbfa] px-3.5 py-2 text-sm outline-none focus:border-[#145346]"
          />
          <label className="flex items-center gap-2 text-xs text-[#4b635b]">
            <input
              type="checkbox"
              checked={offlineAnonymous}
              onChange={(e) => setOfflineAnonymous(e.target.checked)}
              className="h-4 w-4 accent-[#145346]"
            />
            Show publicly as Kind Well-Wisher (Anonymous)
          </label>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-xl bg-[#f5b82e] px-5 py-2.5 text-sm font-extrabold text-[#132620] hover:bg-[#e4a51b] disabled:opacity-60"
          >
            Record Contribution
          </button>
        </form>
      </div>

      {/* Ledger Table */}
      <div className="overflow-hidden rounded-3xl border border-[#d7e3dc] bg-white shadow-xs">
        <div className="border-b border-[#eaf1ed] px-6 py-4">
          <h2 className="text-lg font-extrabold text-[#0f3d34]">
            Contributions Ledger ({contributions.length})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-[#f4f8f5] text-xs font-bold uppercase text-[#4b635b]">
              <tr>
                <th className="px-4 py-3">Receipt</th>
                <th className="px-4 py-3">Supporter</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Payment / Order ID</th>
                <th className="px-4 py-3">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eaf1ed]">
              {contributions.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-8 text-center text-sm text-[#4b635b]"
                  >
                    No contributions recorded yet.
                  </td>
                </tr>
              ) : (
                contributions.map((c) => (
                  <tr key={c.id} className="hover:bg-[#fafcfb]">
                    <td className="px-4 py-3 font-mono text-xs font-bold text-[#145346]">
                      {c.receiptNo}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-[#132620]">
                        {c.donorName || "Well-Wisher"}
                        {c.isAnonymous ? " (Anon)" : ""}
                      </div>
                      {(c.donorEmail || c.donorPhone) && (
                        <div className="text-xs text-[#5c736b]">
                          {[c.donorEmail, c.donorPhone].filter(Boolean).join(" • ")}
                        </div>
                      )}
                    </td>
                    <td className="tabular-nums px-4 py-3 font-extrabold text-[#0f3d34]">
                      {formatINR(c.amountPaise)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          c.status === "captured"
                            ? "bg-emerald-100 text-emerald-800"
                            : c.status === "failed"
                              ? "bg-rose-100 text-rose-800"
                              : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {c.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-[#4b635b]">
                      <div>{c.razorpayPaymentId || c.source}</div>
                      {c.razorpayOrderId && (
                        <div className="text-[10px] text-[#7a8f88]">
                          {c.razorpayOrderId}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#4b635b]">
                      {formatDisplayDateTime(c.capturedAt || c.createdAt)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
