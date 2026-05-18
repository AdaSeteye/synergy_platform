import { cn } from "@/lib/utils";

const statusColors: Record<string, string> = {
  DRAFT: "bg-steel-600/50 text-steel-200",
  SENT: "bg-blue-500/20 text-blue-300",
  ACCEPTED: "bg-emerald-500/20 text-emerald-300",
  REJECTED: "bg-red-500/20 text-red-300",
  EXPIRED: "bg-steel-600/50 text-steel-400",
  PENDING: "bg-amber-500/20 text-amber-300",
  CONFIRMED: "bg-blue-500/20 text-blue-300",
  IN_PRODUCTION: "bg-purple-500/20 text-purple-300",
  READY: "bg-cyan-500/20 text-cyan-300",
  SHIPPED: "bg-indigo-500/20 text-indigo-300",
  DELIVERED: "bg-emerald-500/20 text-emerald-300",
  CANCELLED: "bg-red-500/20 text-red-300",
  PLANNED: "bg-steel-600/50 text-steel-200",
  IN_PROGRESS: "bg-accent-500/20 text-accent-300",
  QUALITY_CHECK: "bg-amber-500/20 text-amber-300",
  COMPLETED: "bg-emerald-500/20 text-emerald-300",
  ON_HOLD: "bg-orange-500/20 text-orange-300",
};

export function StatusBadge({
  status,
  className,
}: {
  status: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "badge",
        statusColors[status] ?? "bg-steel-700 text-steel-300",
        className
      )}
    >
      {status.replace(/_/g, " ")}
    </span>
  );
}
