"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

const STATUSES = [
  "PENDING",
  "CONFIRMED",
  "IN_PRODUCTION",
  "READY",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
] as const;

export function OrderStatusSelect({
  orderId,
  current,
}: {
  orderId: string;
  current: string;
}) {
  const router = useRouter();
  const [status, setStatus] = useState(current);
  const [loading, setLoading] = useState(false);

  const save = async (value: string) => {
    setStatus(value);
    setLoading(true);
    await fetch("/api/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId, status: value }),
    });
    router.refresh();
    setLoading(false);
  };

  return (
    <div className="mt-4 flex items-center gap-2 border-t border-steel-800/80 pt-4">
      <label className="mb-0 text-xs text-steel-500">Update status</label>
      <select
        value={status}
        disabled={loading}
        onChange={(e) => save(e.target.value)}
        className="max-w-xs py-1 text-sm"
      >
        {STATUSES.map((s) => (
          <option key={s} value={s}>
            {s.replace(/_/g, " ")}
          </option>
        ))}
      </select>
    </div>
  );
}
