"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  FileText,
  ShoppingCart,
  Factory,
  MessageSquare,
  Box,
  Settings,
  LogOut,
  LogIn,
  Hexagon,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

type NavItem = { href: string; label: string; icon: LucideIcon };

const adminNav: NavItem[] = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/inventory", label: "Inventory", icon: Package },
  { href: "/admin/quotations", label: "Quotations", icon: FileText },
  { href: "/admin/orders", label: "Orders", icon: ShoppingCart },
  { href: "/admin/production", label: "Production", icon: Factory },
  { href: "/admin/messages", label: "Messages", icon: MessageSquare },
];

const portalNav: NavItem[] = [
  { href: "/portal", label: "Overview", icon: LayoutDashboard },
  { href: "/portal/chat", label: "AI Assistant", icon: MessageSquare },
  { href: "/portal/quote", label: "Request Quote", icon: FileText },
  { href: "/portal/orders", label: "My Orders", icon: ShoppingCart },
  { href: "/portal/designer", label: "3D Designer", icon: Box },
];

export function Sidebar({
  variant,
  userName,
  isGuest = false,
  showSignOut = true,
}: {
  variant: "admin" | "portal";
  userName: string;
  isGuest?: boolean;
  showSignOut?: boolean;
}) {
  const pathname = usePathname();
  const items = variant === "admin" ? adminNav : portalNav;

  return (
    <aside className="glass flex h-full w-64 shrink-0 flex-col border-r border-steel-700/60">
      <div className="flex items-center gap-2 border-b border-steel-700/60 px-5 py-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent-500/20 text-accent-400">
          <Hexagon className="h-5 w-5" strokeWidth={2.5} />
        </div>
        <div>
          <p className="text-sm font-bold tracking-wide text-steel-50">SYNERGY</p>
          <p className="text-xs text-steel-400">
            {variant === "admin" ? "Operations" : "Customer Portal"}
          </p>
        </div>
      </div>

      <nav className="flex-1 space-y-0.5 p-3">
        {items.map((item) => {
          const active =
            pathname === item.href ||
            (item.href !== "/admin" &&
              item.href !== "/portal" &&
              pathname.startsWith(item.href));
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                active
                  ? "bg-accent-500/15 text-accent-300"
                  : "text-steel-400 hover:bg-steel-800/80 hover:text-steel-100"
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-steel-700/60 p-3">
        <p className="truncate px-3 py-1 text-xs text-steel-500">
          {userName}
          {isGuest && " · browsing as guest"}
        </p>
        <Link
          href="/"
          className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-steel-400 hover:bg-steel-800 hover:text-steel-100"
        >
          <Settings className="h-4 w-4" />
          Home
        </Link>
        {isGuest ? (
          <Link
            href="/login"
            className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-accent-400 hover:bg-steel-800"
          >
            <LogIn className="h-4 w-4" />
            Sign in (optional)
          </Link>
        ) : showSignOut ? (
          <form action="/api/auth/logout" method="POST">
            <button
              type="submit"
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-steel-400 hover:bg-steel-800 hover:text-red-300"
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </button>
          </form>
        ) : null}
      </div>
    </aside>
  );
}

function motion({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={className}>{children}</div>;
}
