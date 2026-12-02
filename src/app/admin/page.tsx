import { AdminDashboardClient } from "@/components/AdminDashboardClient";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { getAdminContributions, getCampaignSummary } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const authenticated = await isAdminAuthenticated();
  const summary = authenticated
    ? await getCampaignSummary({ supporterLimit: 50, updateLimit: 50 })
    : null;
  const contributions = authenticated ? await getAdminContributions(150) : [];

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <AdminDashboardClient
          initialAuthenticated={authenticated}
          initialSummary={summary}
          initialContributions={contributions}
        />
      </main>
      <Footer />
    </div>
  );
}
