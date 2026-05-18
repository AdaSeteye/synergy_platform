import { DesignerClient } from "@/components/designer/designer-client";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { resolvePortalCustomer } from "@/lib/portal-customer";

export default async function DesignerPage() {
  const { displayName, isGuest } = await resolvePortalCustomer();

  return (
    <DashboardShell
      variant="portal"
      userName={displayName}
      isGuest={isGuest}
      title="3D product designer"
      description="Describe any stainless product in words — AI builds a multi-part 3D preview"
    >
      <DesignerClient />
    </DashboardShell>
  );
}
