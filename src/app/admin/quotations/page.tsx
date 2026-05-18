import { DashboardShell } from "@/components/layout/dashboard-shell";
import { StatusBadge } from "@/components/ui/badge";
import { requireSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatCurrency, formatDate } from "@/lib/utils";

export default async function AdminQuotationsPage() {
  const session = await requireSession(["ADMIN", "STAFF"]);
  const quotations = await prisma.quotation.findMany({
    include: { customer: true, items: true, order: true },
    orderBy: { createdAt: "desc" },
  });

  return (
    <DashboardShell
      variant="admin"
      userName={session!.name}
      title="Quotations"
      description="Track sent, accepted, and pending quotations"
    >
      <div className="space-y-3">
        {quotations.map((q) => (
          <div key={q.id} className="glass rounded-xl p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-mono text-sm text-accent-400">{q.number}</p>
                <p className="mt-1 font-medium text-steel-100">{q.customer.name}</p>
                <p className="text-xs text-steel-500">{formatDate(q.createdAt)}</p>
              </div>
              <div className="text-right">
                <StatusBadge status={q.status} />
                <p className="mt-2 text-lg font-bold text-steel-50">
                  {formatCurrency(q.total)}
                </p>
              </div>
            </div>
            <ul className="mt-3 space-y-1 border-t border-steel-800/80 pt-3 text-sm text-steel-400">
              {q.items.map((item) => (
                <li key={item.id}>
                  {item.description} × {item.quantity}
                </li>
              ))}
            </ul>
            {q.order && (
              <p className="mt-2 text-xs text-emerald-400">
                Linked order: {q.order.number}
              </p>
            )}
          </div>
        ))}
      </div>
    </DashboardShell>
  );
}
