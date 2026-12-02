import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { getEnvConfig } from "@/lib/env";

export default function PrivacyPolicyPage() {
  const { organizerName, organizerEmail } = getEnvConfig();

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-bold text-[#145346] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Campaign
        </Link>

        <article className="mt-4 rounded-3xl border border-[#d7e3dc] bg-white p-6 shadow-sm sm:p-8 space-y-4 text-sm leading-relaxed text-[#253b34]">
          <h1 className="text-2xl font-extrabold text-[#0f3d34]">
            Privacy Policy
          </h1>
          <p>
            <strong>{organizerName}</strong> respects your privacy. Optional
            details you provide while contributing (such as name, email, phone
            number, or a personal note) are used solely to process your
            contribution via Razorpay, issue a confirmation receipt, and display
            your name on the public Thank You Wall (unless you choose the
            anonymous option).
          </p>
          <p>
            Payment credentials (card numbers, UPI PINs, or bank logins) are
            never stored on our servers and are processed securely by Razorpay
            under PCI-DSS compliant infrastructure.
          </p>
          <p>
            Email addresses and phone numbers are never displayed publicly. For
            data removal or privacy requests, contact{" "}
            <span className="font-semibold text-[#0f3d34]">
              {organizerEmail}
            </span>
            .
          </p>
        </article>
      </main>
      <Footer />
    </div>
  );
}
