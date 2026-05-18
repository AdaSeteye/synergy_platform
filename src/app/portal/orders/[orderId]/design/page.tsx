import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { DesignViewerClient } from "@/components/designer/design-viewer-client";
import { getDesignConfigForOrder, orderRequiresDesign } from "@/lib/design";
import { resolvePortalCustomer } from "@/lib/portal-customer";
import { prisma } from "@/lib/db";
import { notFound, redirect } from "next/navigation";

export default async function PortalOrderDesignPage({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  const { orderId } = await params;
  const { customer, displayName, isGuest } = await resolvePortalCustomer();

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { items: true, design: true },
  });

  if (!order || order.customerId !== customer.id) {
    notFound();
  }

  if (!orderRequiresDesign(order.items)) {
    redirect("/portal/orders");
  }

  const design = await getDesignConfigForOrder(orderId);
  if (!design) notFound();

  const source =
    order.design || design.designId !== "inferred"
      ? "Approved design linked to your order"
      : "Preview generated from your order specifications";

  return (
    <DashboardShell
      variant="portal"
      userName={displayName}
      isGuest={isGuest}
      title={`3D design · ${order.number}`}
      description="Custom fabrication preview for your order"
    >
      <Link
        href="/portal/orders"
        className="mb-6 inline-flex items-center gap-2 text-sm text-steel-400 hover:text-accent-300"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to orders
      </Link>
      <DesignViewerClient
        spec={design.spec}
        title={design.name}
        subtitle={source}
      />
    </DashboardShell>
  );
}
