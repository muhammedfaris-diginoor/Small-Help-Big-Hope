import Link from "next/link";
import { ArrowLeft, Mail, MapPin } from "lucide-react";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { getEnvConfig } from "@/lib/env";

export default function ContactPage() {
  const { organizerName, organizerEmail, organizerCity } = getEnvConfig();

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

        <div className="mt-4 rounded-3xl border border-[#d7e3dc] bg-white p-6 shadow-sm sm:p-8 space-y-5">
          <h1 className="text-2xl font-extrabold text-[#0f3d34]">
            Contact &amp; Initiative Details
          </h1>
          <p className="text-sm leading-relaxed text-[#253b34]">
            For any questions regarding this personal bank loan closure support
            initiative, payment receipts, or progress updates, please reach out:
          </p>

          <div className="space-y-3 rounded-2xl bg-[#f4f8f5] p-5 text-sm text-[#132620]">
            <div>
              <span className="font-bold text-[#0f3d34]">Initiative:</span>{" "}
              {organizerName}
            </div>
            <div className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-[#145346]" />
              <span>{organizerEmail}</span>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-[#145346]" />
              <span>{organizerCity}</span>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
