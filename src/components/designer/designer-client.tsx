"use client";

import dynamic from "next/dynamic";

const ProductDesigner = dynamic(
  () =>
    import("@/components/designer/product-designer").then(
      (m) => m.ProductDesigner
    ),
  {
    ssr: false,
    loading: () => (
      <div className="glass flex h-[420px] items-center justify-center rounded-xl text-steel-500">
        Loading 3D designer…
      </div>
    ),
  }
);

export function DesignerClient() {
  return <ProductDesigner />;
}
