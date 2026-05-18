import { Box } from "lucide-react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { QuotationActions } from "@/components/portal/quotation-actions";
import { OrderDesignLink } from "@/components/orders/order-design-link";
import { StatusBadge } from "@/components/ui/badge";
import { orderRequiresDesign } from "@/lib/design";
import { resolvePortalCustomer } from "@/lib/portal-customer";
import { prisma } from "@/lib/db";
import { formatCurrency, formatDate } from "@/lib/utils";

export default async function PortalOrdersPage() {
  const { customer, displayName, isGuest } = await resolvePortalCustomer();

  const [quotations, orders] = await Promise.all([
    prisma.quotation.findMany({
      where: { customerId: customer.id },
      include: { items: true, order: true, design: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.order.findMany({
      where: { customerId: customer.id },
      include: { items: true, production: true, design: true },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return (
    <DashboardShell
      variant="portal"
      userName={displayName}
      isGuest={isGuest}
      title="Orders & quotations"
      description="Review quotes, confirm orders, and track delivery"
    >
      <section className="mb-10">
        <h2 className="mb-4 text-lg font-semibold text-steel-100">Quotations</h2>
        <div className="space-y-3">
          {quotations.map((q) => (
            <div key={q.id} className="glass rounded-xl p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-sm text-accent-400">{q.number}</p>
                  <p className="text-xs text-steel-500">{formatDate(q.createdAt)}</p>
                </div>
                <div className="text-right">
                  <StatusBadge status={q.status} />
                  <p className="mt-2 font-bold">{formatCurrency(q.total)}</p>
                </div>
              </div>
              <ul className="mt-2 text-sm text-steel-400">
                {q.items.map((i) => (
                  <li key={i.id}>
                    {i.description} × {i.quantity}
                  </li>
                ))}
              </ul>
              {orderRequiresDesign(q.items) && (
                <p className="mt-2 flex items-center gap-1 text-xs text-accent-400/90">
                  <Box className="h-3.5 w-3.5" />
                  {q.design
                    ? "3D design attached — carries to order when accepted"
                    : "3D preview will be generated from custom line items"}
                </p>
              )}
              <div className="mt-3">
                <QuotationActions quotationId={q.id} status={q.status} />
              </div>
            </div>
          ))}
          {quotations.length === 0 && (
            <p className="text-steel-500">No quotations yet.</p>
          )}
        </div>
      </section>

      <section>
        <h2 className="mb-4 text-lg font-semibold text-steel-100">Orders</h2>
        <div className="space-y-3">
          {orders.map((order) => (
            <div key={order.id} className="glass rounded-xl p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-sm text-accent-400">{order.number}</p>
                  <p className="text-xs text-steel-500">
                    {formatDate(order.createdAt)}
                    {order.deliveryEta &&
                      ` · Delivery ETA ${formatDate(order.deliveryEta)}`}
                  </p>
                </div>
                <StatusBadge status={order.status} />
              </div>
              <p className="mt-2 font-bold">{formatCurrency(order.total)}</p>
              {order.production.length > 0 && (
                <div className="mt-3 border-t border-steel-800/80 pt-3">
                  <p className="text-xs font-medium text-steel-500">Production</p>
                  {order.production.map((t) => (
                    <p key={t.id} className="text-sm text-steel-400">
                      {t.title}: {t.progress}% ({t.status.replace(/_/g, " ")})
                    </p>
                  ))}
                </div>
              )}
              <OrderDesignLink
                orderId={order.id}
                items={order.items}
                basePath="portal"
              />
            </div>
          ))}
          {orders.length === 0 && (
            <p className="text-steel-500">No orders yet. Accept a quotation to create one.</p>
          )}
        </div>
      </section>
    </DashboardShell>
  );
}
