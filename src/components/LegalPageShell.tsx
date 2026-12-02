import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Footer } from "./Footer";
import { Navbar } from "./Navbar";

interface LegalPageShellProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

export function LegalPageShell({
  title,
  subtitle,
  children,
}: LegalPageShellProps) {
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

        <article className="mt-4 rounded-3xl border border-emerald-950/10 bg-white p-6 shadow-sm sm:p-8">
          <h1 className="text-2xl font-extrabold text-[#0f3d34] sm:text-3xl">
            {title}
          </h1>
          <p className="mt-1 text-sm text-[#52665e]">{subtitle}</p>
          <div className="mt-6 space-y-4 text-sm leading-relaxed text-[#243b33]">
            {children}
          </div>
        </article>
      </main>
      <Footer />
    </div>
  );
}
