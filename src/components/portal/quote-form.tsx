"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Plus, Trash2, Box } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { parseStoredDesign } from "@/lib/design-spec";

type Product = {
  id: string;
  name: string;
  sku: string;
  basePrice: number;
  unit: string;
  inventory?: { quantity: number; reservedQty: number } | null;
};

type SavedDesign = {
  id: string;
  name: string;
  config: string;
  quotationId: string | null;
  orderId: string | null;
};

type Line = {
  productId: string;
  description: string;
  quantity: number;
};

export function QuoteForm({ initialDesignId }: { initialDesignId?: string }) {
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [designs, setDesigns] = useState<SavedDesign[]>([]);
  const [designId, setDesignId] = useState(initialDesignId ?? "");
  const [lines, setLines] = useState<Line[]>([
    { productId: "", description: "", quantity: 1 },
  ]);
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/inventory")
      .then((r) => r.json())
      .then((d) => setProducts(d.products ?? []));
    fetch("/api/designs")
      .then((r) => r.json())
      .then((d) => setDesigns(d.designs ?? []));
  }, []);

  useEffect(() => {
    if (!initialDesignId || products.length === 0) return;
    const design = designs.find((d) => d.id === initialDesignId);
    const custom = products.find((p) => p.sku === "CUS-TANKER-BASE");
    setDesignId(initialDesignId);
    if (design) {
      const spec = parseStoredDesign(design.config);
      setLines([
        {
          productId: custom?.id ?? "",
          description: design.name || spec.description.slice(0, 80),
          quantity: 1,
        },
      ]);
    }
  }, [initialDesignId, designs, products]);

  const addLine = () =>
    setLines((l) => [...l, { productId: "", description: "", quantity: 1 }]);

  const removeLine = (i: number) =>
    setLines((l) => l.filter((_, idx) => idx !== i));

  const updateLine = (i: number, patch: Partial<Line>) => {
    setLines((prev) =>
      prev.map((line, idx) => {
        if (idx !== i) return line;
        const next = { ...line, ...patch };
        if (patch.productId) {
          const p = products.find((x) => x.id === patch.productId);
          if (p) next.description = p.name;
        }
        return next;
      })
    );
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    const payload = lines
      .filter((l) => l.description && l.quantity > 0)
      .map((l) => ({
        productId: l.productId || undefined,
        description: l.description,
        quantity: l.quantity,
      }));

    if (payload.length === 0) {
      setError("Add at least one line item");
      setLoading(false);
      return;
    }

    try {
      const res = await fetch("/api/quotations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lines: payload,
          notes,
          designId: designId || undefined,
        }),
      });
      if (!res.ok) {
        const d = await res.json();
        setError(d.error ?? "Failed to create quotation");
        return;
      }
      if (typeof window !== "undefined") {
        sessionStorage.removeItem("synergy_pending_design_id");
      }
      router.push("/portal/orders");
      router.refresh();
    } catch {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  };

  const availableDesigns = designs.filter((d) => !d.quotationId && !d.orderId);

  return (
    <form onSubmit={submit} className="space-y-6">
      <div className="glass space-y-4 rounded-xl p-6">
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-semibold text-steel-100">3D design (optional)</h3>
          <Link href="/portal/designer" className="text-xs text-accent-400 hover:underline">
            Open designer
          </Link>
        </div>
        <label>Attach saved tanker design</label>
        <select
          value={designId}
          onChange={(e) => setDesignId(e.target.value)}
        >
          <option value="">None — or infer from custom line items</option>
          {availableDesigns.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
        {designId && (
          <p className="flex items-center gap-2 text-xs text-emerald-400">
            <Box className="h-3.5 w-3.5" />
            This design will be linked to your quotation and order
          </p>
        )}
      </div>

      <div className="glass space-y-4 rounded-xl p-6">
        <h3 className="font-semibold text-steel-100">Line items</h3>
        {lines.map((line, i) => {
          const product = products.find((p) => p.id === line.productId);
          const available =
            (product?.inventory?.quantity ?? 0) -
            (product?.inventory?.reservedQty ?? 0);
          return (
            <div
              key={i}
              className="grid gap-3 rounded-lg border border-steel-700/50 bg-steel-900/50 p-4 md:grid-cols-[1fr_100px_40px]"
            >
              <div className="grid gap-3 md:grid-cols-2">
                <div>
                  <label>Product</label>
                  <select
                    value={line.productId}
                    onChange={(e) =>
                      updateLine(i, { productId: e.target.value })
                    }
                  >
                    <option value="">Custom / describe below</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.sku})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label>Description</label>
                  <input
                    value={line.description}
                    onChange={(e) =>
                      updateLine(i, { description: e.target.value })
                    }
                    placeholder="Product or custom fabrication"
                    required
                  />
                </div>
                {product && (
                  <p className="text-xs text-steel-500 md:col-span-2">
                    Available: {available} {product.unit} ·{" "}
                    {formatCurrency(product.basePrice)}/{product.unit}
                  </p>
                )}
              </div>
              <div>
                <label>Qty</label>
                <input
                  type="number"
                  min={0.01}
                  step={1}
                  value={line.quantity}
                  onChange={(e) =>
                    updateLine(i, { quantity: parseFloat(e.target.value) || 1 })
                  }
                />
              </div>
              <div className="flex items-end">
                <button
                  type="button"
                  onClick={() => removeLine(i)}
                  className="btn-ghost p-2"
                  disabled={lines.length === 1}
                >
                  <Trash2 className="h-4 w-4 text-red-400" />
                </button>
              </div>
            </div>
          );
        })}
        <button type="button" onClick={addLine} className="btn-secondary text-sm">
          <Plus className="h-4 w-4" />
          Add line
        </button>
      </div>

      <div className="glass rounded-xl p-6">
        <label>Notes (optional)</label>
        <textarea
          rows={3}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Delivery requirements, specifications…"
        />
      </div>

      {error && <p className="text-sm text-red-400">{error}</p>}

      <button type="submit" disabled={loading} className="btn-primary">
        {loading ? "Generating quotation…" : "Generate quotation"}
      </button>
    </form>
  );
}
