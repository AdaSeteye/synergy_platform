import { DashboardShell } from "@/components/layout/dashboard-shell";
import { InventoryTable } from "@/components/admin/inventory-table";
import { requireSession } from "@/lib/auth";
import { prisma } from "@/lib/db";

export default async function InventoryPage() {
  const session = await requireSession(["ADMIN", "STAFF"]);
  const products = await prisma.product.findMany({
    include: { inventory: true },
    orderBy: { name: "asc" },
  });

  return (
    <DashboardShell
      variant="admin"
      userName={session!.name}
      title="Inventory"
      description="Real-time stock for raw materials, sheets, pipes, and finished goods"
    >
      <InventoryTable products={products} />
    </DashboardShell>
  );
}
