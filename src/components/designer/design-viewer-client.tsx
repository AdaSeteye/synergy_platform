"use client";

import dynamic from "next/dynamic";
import type { DesignSpec } from "@/lib/design-spec";

const DesignViewer = dynamic(
  () =>
    import("@/components/designer/design-viewer").then((m) => m.DesignViewer),
  {
    ssr: false,
    loading: () => (
      <div className="glass flex h-[420px] items-center justify-center rounded-xl text-steel-500">
        Loading 3D model…
      </div>
    ),
  }
);

export function DesignViewerClient(props: {
  spec: DesignSpec;
  title: string;
  subtitle?: string;
}) {
  return <DesignViewer {...props} />;
}
