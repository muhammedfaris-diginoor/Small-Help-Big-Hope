import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { getEnvConfig } from "@/lib/env";

export default function TermsPage() {
  const { organizerName } = getEnvConfig();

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
            Terms &amp; Conditions
          </h1>
          <p>
            By participating in <strong>{organizerName}</strong>, you acknowledge
            that all contributions are strictly voluntary gifts of personal
            support towards closing an existing bank loan (target ₹40,00,000).
          </p>
          <p>
            There is no obligation to contribute, and no goods, services, equity,
            or tax-exempt (80G) receipts are offered in exchange for any
            contribution.
          </p>
          <p>
            Collection totals and milestone updates are published transparently
            on this website. Online payments are processed via Razorpay in Indian
            Rupees (INR).
          </p>
        </article>
      </main>
      <Footer />
    </div>
  );
}
