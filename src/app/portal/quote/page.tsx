import { Suspense } from "react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { QuotePageClient } from "@/app/portal/quote/quote-page-client";
import { resolvePortalCustomer } from "@/lib/portal-customer";

export default async function QuotePage() {
  const { displayName, isGuest } = await resolvePortalCustomer();

  return (
    <DashboardShell
      variant="portal"
      userName={displayName}
      isGuest={isGuest}
      title="Request quotation"
      description="Submit requirements — stock check, pricing, and optional 3D design"
    >
      <Suspense fallback={<p className="text-steel-500">Loading…</p>}>
        <QuotePageClient />
      </Suspense>
    </DashboardShell>
  );
}
