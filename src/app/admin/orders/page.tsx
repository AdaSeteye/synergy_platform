import { DashboardShell } from "@/components/layout/dashboard-shell";
import { OrderStatusSelect } from "@/components/admin/order-status-select";
import { OrderDesignLink } from "@/components/orders/order-design-link";
import { StatusBadge } from "@/components/ui/badge";
import { requireSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatCurrency, formatDate } from "@/lib/utils";

export default async function AdminOrdersPage() {
  const session = await requireSession(["ADMIN", "STAFF"]);
  const orders = await prisma.order.findMany({
    include: { customer: true, items: true, design: true },
    orderBy: { createdAt: "desc" },
  });

  return (
    <DashboardShell
      variant="admin"
      userName={session!.name}
      title="Orders"
      description="Confirmed orders, delivery status, and fulfillment"
    >
      <div className="space-y-3">
        {orders.map((order) => (
          <div key={order.id} className="glass rounded-xl p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-mono text-sm text-accent-400">{order.number}</p>
                <p className="mt-1 font-medium text-steel-100">
                  {order.customer.name}
                </p>
                <p className="text-xs text-steel-500">
                  {formatDate(order.createdAt)}
                  {order.deliveryEta &&
                    ` · ETA ${formatDate(order.deliveryEta)}`}
                </p>
              </div>
              <div className="text-right">
                <StatusBadge status={order.status} />
                <p className="mt-2 font-bold text-steel-50">
                  {formatCurrency(order.total)}
                </p>
              </div>
            </div>
            <OrderStatusSelect orderId={order.id} current={order.status} />
            <OrderDesignLink
              orderId={order.id}
              items={order.items}
              basePath="admin"
            />
          </div>
        ))}
        {orders.length === 0 && (
          <p className="text-steel-500">No orders yet.</p>
        )}
      </div>
    </DashboardShell>
  );
}
