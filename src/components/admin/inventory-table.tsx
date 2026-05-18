"use client";

import { useState } from "react";
import { StatusBadge } from "@/components/ui/badge";

type Row = {
  id: string;
  sku: string;
  name: string;
  category: string;
  unit: string;
  minStock: number;
  inventory: { quantity: number; reservedQty: number; location: string | null } | null;
};

export function InventoryTable({ products }: { products: Row[] }) {
  const [rows, setRows] = useState(products);
  const [editing, setEditing] = useState<string | null>(null);
  const [qty, setQty] = useState(0);

  const save = async (productId: string) => {
    const res = await fetch("/api/inventory", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId, quantity: qty }),
    });
    if (res.ok) {
      setRows((r) =>
        r.map((p) =>
          p.id === productId
            ? {
                ...p,
                inventory: {
                  quantity: qty,
                  reservedQty: p.inventory?.reservedQty ?? 0,
                  location: p.inventory?.location ?? null,
                },
              }
            : p
        )
      );
      setEditing(null);
    }
  };

  return (
    <div className="glass overflow-hidden rounded-xl">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-steel-700/60 bg-steel-900/80 text-steel-400">
          <tr>
            <th className="px-4 py-3 font-medium">SKU</th>
            <th className="px-4 py-3 font-medium">Product</th>
            <th className="px-4 py-3 font-medium">Category</th>
            <th className="px-4 py-3 font-medium">On hand</th>
            <th className="px-4 py-3 font-medium">Reserved</th>
            <th className="px-4 py-3 font-medium">Status</th>
            <th className="px-4 py-3 font-medium">Actions</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((p) => {
            const q = p.inventory?.quantity ?? 0;
            const low = q <= p.minStock;
            return (
              <tr
                key={p.id}
                className="border-b border-steel-800/60 hover:bg-steel-800/30"
              >
                <td className="px-4 py-3 font-mono text-xs text-steel-400">
                  {p.sku}
                </td>
                <td className="px-4 py-3 text-steel-100">{p.name}</td>
                <td className="px-4 py-3 text-steel-400">{p.category}</td>
                <td className="px-4 py-3">
                  {editing === p.id ? (
                    <input
                      type="number"
                      className="w-24"
                      value={qty}
                      onChange={(e) => setQty(parseInt(e.target.value, 10))}
                    />
                  ) : (
                    <span>
                      {q} {p.unit}
                    </span>
                  )}
                </td>
                <td className="px-4 py-3 text-steel-400">
                  {p.inventory?.reservedQty ?? 0}
                </td>
                <td className="px-4 py-3">
                  {low ? (
                    <StatusBadge status="ON_HOLD" className="!bg-amber-500/20 !text-amber-300" />
                  ) : (
                    <span className="badge bg-emerald-500/20 text-emerald-300">
                      OK
                    </span>
                  )}
                </td>
                <td className="px-4 py-3">
                  {editing === p.id ? (
                    <button
                      type="button"
                      onClick={() => save(p.id)}
                      className="btn-primary py-1 text-xs"
                    >
                      Save
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(p.id);
                        setQty(q);
                      }}
                      className="btn-ghost py-1 text-xs"
                    >
                      Adjust
                    </button>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
