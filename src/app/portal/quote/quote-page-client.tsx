"use client";

import { useSearchParams } from "next/navigation";
import { QuoteForm } from "@/components/portal/quote-form";

export function QuotePageClient() {
  const searchParams = useSearchParams();
  const designId =
    searchParams.get("designId") ??
    (typeof window !== "undefined"
      ? sessionStorage.getItem("synergy_pending_design_id")
      : null);

  return <QuoteForm initialDesignId={designId ?? undefined} />;
}
