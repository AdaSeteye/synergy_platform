"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function QuotationActions({
  quotationId,
  status,
}: {
  quotationId: string;
  status: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  if (status !== "SENT") return null;

  const act = async (action: "accept" | "reject") => {
    setLoading(true);
    await fetch("/api/quotations", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ quotationId, action }),
    });
    router.refresh();
    setLoading(false);
  };

  return (
    <div className="flex gap-2">
      <button
        type="button"
        disabled={loading}
        onClick={() => act("accept")}
        className="btn-primary py-1 text-xs"
      >
        Accept & create order
      </button>
      <button
        type="button"
        disabled={loading}
        onClick={() => act("reject")}
        className="btn-secondary py-1 text-xs"
      >
        Decline
      </button>
    </div>
  );
}
