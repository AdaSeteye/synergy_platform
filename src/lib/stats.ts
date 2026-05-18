import { prisma } from "@/lib/db";

export async function getAdminStats() {
  const [
    productCount,
    lowStock,
    openQuotes,
    activeOrders,
    productionTasks,
    recentActivity,
  ] = await Promise.all([
    prisma.product.count(),
    prisma.product.findMany({
      include: { inventory: true },
    }),
    prisma.quotation.count({
      where: { status: { in: ["SENT", "DRAFT"] } },
    }),
    prisma.order.count({
      where: {
        status: {
          in: ["PENDING", "CONFIRMED", "IN_PRODUCTION", "READY"],
        },
      },
    }),
    prisma.productionTask.count({
      where: { status: { not: "COMPLETED" } },
    }),
    prisma.activityLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
    }),
  ]);

  const lowStockCount = lowStock.filter(
    (p) => (p.inventory?.quantity ?? 0) <= p.minStock
  ).length;

  return {
    productCount,
    lowStockCount,
    openQuotes,
    activeOrders,
    productionTasks,
    recentActivity,
  };
}
