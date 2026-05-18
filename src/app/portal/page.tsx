import Link from "next/link";
import { redirect } from "next/navigation";
import { MessageSquare, FileText, ShoppingCart, Box } from "lucide-react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { StatCard } from "@/components/ui/stat-card";
import { resolvePortalCustomer } from "@/lib/portal-customer";
import { isDatabaseConfigured, prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function PortalPage() {
  if (!isDatabaseConfigured()) {
    redirect("/setup?reason=database");
  }

  let customer;
  let displayName: string;
  let isGuest: boolean;

  try {
    ({ customer, displayName, isGuest } = await resolvePortalCustomer());
  } catch (e) {
    console.error("[portal]", e);
    redirect("/setup?reason=database");
  }

  let quotes = 0;
  let orders = 0;
  let designs = 0;

  try {
    [quotes, orders, designs] = await Promise.all([
      prisma.quotation.count({ where: { customerId: customer.id } }),
      prisma.order.count({ where: { customerId: customer.id } }),
      prisma.productDesign.count({ where: { customerId: customer.id } }),
    ]);
  } catch (e) {
    console.error("[portal] db counts", e);
    redirect("/setup?reason=tables");
  }

  const quickLinks = [
    { href: "/portal/chat", icon: MessageSquare, label: "AI Assistant" },
    { href: "/portal/quote", icon: FileText, label: "Request quote" },
    { href: "/portal/orders", icon: ShoppingCart, label: "Orders & quotes" },
    { href: "/portal/designer", icon: Box, label: "3D designer" },
  ];

  return (
    <DashboardShell
      variant="portal"
      userName={displayName}
      isGuest={isGuest}
      title={isGuest ? "Welcome to Synergy" : `Welcome, ${displayName.split(" ")[0]}`}
      description={
        isGuest
          ? "No sign-in required — chat, quote, design, and order in this browser session"
          : customer.company ?? "Your Synergy customer portal"
      }
    >
      {isGuest && (
        <div className="glass mb-6 rounded-xl border border-accent-500/30 bg-accent-500/10 px-5 py-4 text-sm text-steel-200">
          You are using the portal as a <strong className="text-accent-300">guest</strong>.
          Your quotes and orders stay on this device.{" "}
          <Link href="/login" className="text-accent-400 underline hover:text-accent-300">
            Sign in
          </Link>{" "}
          to save them to an account (optional).
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Quotations" value={quotes} icon={FileText} accent="blue" />
        <StatCard label="Orders" value={orders} icon={ShoppingCart} accent="green" />
        <StatCard label="Saved designs" value={designs} icon={Box} accent="purple" />
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {quickLinks.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="glass card-hover flex flex-col items-center rounded-xl p-6 text-center"
          >
            <link.icon className="mb-3 h-8 w-8 text-accent-400" />
            <span className="font-medium text-steel-100">{link.label}</span>
          </Link>
        ))}
      </div>
    </DashboardShell>
  );
}
