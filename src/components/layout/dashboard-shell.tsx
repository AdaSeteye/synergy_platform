import { Sidebar } from "@/components/layout/sidebar";

export function DashboardShell({
  variant,
  userName,
  title,
  description,
  children,
  isGuest,
  showSignOut = true,
}: {
  variant: "admin" | "portal";
  userName: string;
  title: string;
  description?: string;
  children: React.ReactNode;
  isGuest?: boolean;
  showSignOut?: boolean;
}) {
  return (
    <div className="flex min-h-screen">
      <Sidebar
        variant={variant}
        userName={userName}
        isGuest={isGuest}
        showSignOut={showSignOut}
      />
      <main className="flex min-w-0 flex-1 flex-col">
        <header className="glass border-b border-steel-700/60 px-8 py-6">
          <h1 className="text-2xl font-bold text-steel-50">{title}</h1>
          {description && (
            <p className="mt-1 text-sm text-steel-400">{description}</p>
          )}
        </header>
        <div className="flex-1 overflow-auto p-8">{children}</div>
      </main>
    </div>
  );
}
