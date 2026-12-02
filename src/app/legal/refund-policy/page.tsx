import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { getEnvConfig } from "@/lib/env";

export default function RefundPolicyPage() {
  const { organizerEmail } = getEnvConfig();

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
            Contribution &amp; Refund Policy
          </h1>
          <p>
            All contributions made on Small Help, Big Hope are voluntary personal
            support payments directed towards bank loan closure and are generally
            non-refundable once captured.
          </p>
          <p>
            However, if you experience a duplicate payment, an accidental
            incorrect amount entry, or a technical error where funds were debited
            without confirmation, please email{" "}
            <span className="font-semibold text-[#0f3d34]">
              {organizerEmail}
            </span>{" "}
            within 7 days with your Razorpay Payment ID and Receipt Number.
            Verified duplicate or erroneous transactions will be refunded back to
            the original payment method within 5&ndash;7 business days.
          </p>
        </article>
      </main>
      <Footer />
    </div>
  );
}
