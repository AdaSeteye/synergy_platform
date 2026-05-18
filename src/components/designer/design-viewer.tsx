"use client";

import type { DesignSpec } from "@/lib/design-spec";
import { specSummary } from "@/lib/design-spec";
import { DesignCanvas } from "@/components/designer/design-canvas";

export function DesignViewer({
  spec,
  title,
  subtitle,
}: {
  spec: DesignSpec;
  title: string;
  subtitle?: string;
}) {
  return (
    <div className="glass overflow-hidden rounded-xl">
      <div className="border-b border-steel-700/60 px-4 py-3">
        <p className="font-medium text-steel-100">{title}</p>
        {subtitle && <p className="text-xs text-steel-500">{subtitle}</p>}
        <p className="mt-1 text-xs text-steel-400 line-clamp-3">{spec.description}</p>
        <p className="mt-1 text-xs text-accent-400/90">{specSummary(spec)}</p>
      </div>
      <DesignCanvas spec={spec} />
    </div>
  );
}
