import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export function StatCard({
  label,
  value,
  sub,
  icon: Icon,
  accent,
}: {
  label: string;
  value: string | number;
  sub?: string;
  icon: LucideIcon;
  accent?: "blue" | "green" | "amber" | "purple";
}) {
  const accents = {
    blue: "bg-blue-500/15 text-blue-400",
    green: "bg-emerald-500/15 text-emerald-400",
    amber: "bg-amber-500/15 text-amber-400",
    purple: "bg-purple-500/15 text-purple-400",
  };

  return (
    <div className="glass card-hover rounded-xl p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-steel-400">{label}</p>
          <p className="mt-1 text-2xl font-bold text-steel-50">{value}</p>
          {sub && <p className="mt-1 text-xs text-steel-500">{sub}</p>}
        </div>
        <div
          className={cn(
            "flex h-10 w-10 items-center justify-center rounded-lg",
            accent ? accents[accent] : "bg-accent-500/15 text-accent-400"
          )}
        >
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  );
}
