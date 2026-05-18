import { DashboardShell } from "@/components/layout/dashboard-shell";
import { ProductionBoard } from "@/components/admin/production-board";
import { requireSession } from "@/lib/auth";
import { prisma } from "@/lib/db";

export default async function ProductionPage() {
  const session = await requireSession(["ADMIN", "STAFF"]);
  const tasks = await prisma.productionTask.findMany({
    include: { order: { include: { customer: true } } },
    orderBy: { createdAt: "desc" },
  });

  return (
    <DashboardShell
      variant="admin"
      userName={session!.name}
      title="Production"
      description="Manufacturing tasks, progress, and material tracking"
    >
      <ProductionBoard tasks={tasks} />
    </DashboardShell>
  );
}
