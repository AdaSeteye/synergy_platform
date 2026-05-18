import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { DesignViewerClient } from "@/components/designer/design-viewer-client";
import { requireSession } from "@/lib/auth";
import { getDesignConfigForOrder, orderRequiresDesign } from "@/lib/design";
import { prisma } from "@/lib/db";
import { notFound, redirect } from "next/navigation";

export default async function AdminOrderDesignPage({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  const session = await requireSession(["ADMIN", "STAFF"]);
  const { orderId } = await params;

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { items: true, customer: true, design: true },
  });

  if (!order) notFound();
  if (!orderRequiresDesign(order.items)) redirect("/admin/orders");

  const design = await getDesignConfigForOrder(orderId);
  if (!design) notFound();

  return (
    <DashboardShell
      variant="admin"
      userName={session!.name}
      title={`3D design · ${order.number}`}
      description={`${order.customer.name} — manufacturing preview`}
    >
      <Link
        href="/admin/orders"
        className="mb-6 inline-flex items-center gap-2 text-sm text-steel-400 hover:text-accent-300"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to orders
      </Link>
      <DesignViewerClient
        spec={design.spec}
        title={design.name}
        subtitle={
          order.design
            ? "Customer-approved design on file"
            : "Inferred from order line items"
        }
      />
    </DashboardShell>
  );
}
