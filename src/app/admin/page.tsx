import Link from "next/link";
import { Package, FileText, ShoppingCart, Factory, AlertTriangle } from "lucide-react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { StatCard } from "@/components/ui/stat-card";
import { requireSession } from "@/lib/auth";
import { getAdminStats } from "@/lib/stats";
import { formatDate } from "@/lib/utils";

export default async function AdminDashboardPage() {
  const session = await requireSession(["ADMIN", "STAFF"]);
  const stats = await getAdminStats();

  return (
    <DashboardShell
      variant="admin"
      userName={session!.name}
      title="Operations dashboard"
      description="Overview of inventory, quotations, orders, and production"
    >
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Products"
          value={stats.productCount}
          icon={Package}
          accent="blue"
        />
        <StatCard
          label="Low stock alerts"
          value={stats.lowStockCount}
          sub={stats.lowStockCount > 0 ? "Restock recommended" : "All healthy"}
          icon={AlertTriangle}
          accent="amber"
        />
        <StatCard
          label="Open quotations"
          value={stats.openQuotes}
          icon={FileText}
          accent="purple"
        />
        <StatCard
          label="Active orders"
          value={stats.activeOrders}
          icon={ShoppingCart}
          accent="green"
        />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <div className="glass rounded-xl p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold text-steel-100">Quick actions</h2>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {[
              { href: "/admin/inventory", label: "Manage inventory" },
              { href: "/admin/quotations", label: "Review quotations" },
              { href: "/admin/orders", label: "Update orders" },
              { href: "/admin/production", label: "Production board" },
            ].map((a) => (
              <Link
                key={a.href}
                href={a.href}
                className="rounded-lg border border-steel-700/60 bg-steel-800/50 px-4 py-3 text-sm text-steel-200 transition-colors hover:border-accent-500/40 hover:text-accent-300"
              >
                {a.label}
              </Link>
            ))}
          </div>
        </div>

        <div className="glass rounded-xl p-6">
          <div className="mb-4 flex items-center gap-2">
            <Factory className="h-5 w-5 text-accent-400" />
            <h2 className="font-semibold text-steel-100">Production in progress</h2>
          </div>
          <p className="text-3xl font-bold text-steel-50">{stats.productionTasks}</p>
          <p className="mt-1 text-sm text-steel-400">Open manufacturing tasks</p>
          <Link href="/admin/production" className="btn-secondary mt-4 inline-flex">
            View board
          </Link>
        </div>
      </div>

      <div className="glass mt-8 rounded-xl p-6">
        <h2 className="mb-4 font-semibold text-steel-100">Recent activity</h2>
        <ul className="space-y-3">
          {stats.recentActivity.map((log) => (
            <li
              key={log.id}
              className="flex items-start justify-between gap-4 border-b border-steel-800/80 pb-3 last:border-0 last:pb-0"
            >
              <span className="text-sm text-steel-300">{log.message}</span>
              <span className="shrink-0 text-xs text-steel-500">
                {formatDate(log.createdAt)}
              </span>
            </li>
          ))}
          {stats.recentActivity.length === 0 && (
            <li className="text-sm text-steel-500">No activity yet</li>
          )}
        </ul>
      </div>
    </DashboardShell>
  );
}
