"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Sparkles, Save } from "lucide-react";
import type { DesignSpec } from "@/lib/design-spec";
import { DEFAULT_DESIGN_SPEC, specSummary } from "@/lib/design-spec";
import { DesignCanvas } from "@/components/designer/design-canvas";
import { CadPanel } from "@/components/designer/cad-panel";

const EXAMPLES = [
  "4m x 2m rectangular stainless tank with cone bottom discharge",
  "Pipe rack with 6 parallel 304 pipes, 8 meters long",
  "Welded steel platform frame 3m wide, 2.5m tall with top beam",
  "Spherical 316 storage vessel, 3m diameter",
  "Heat exchanger shell with 5 tube bundle, 4m length",
];

export function ProductDesigner() {
  const router = useRouter();
  const [description, setDescription] = useState(
    "3-compartment stainless tanker, 8m length, 2.4m diameter, 316 marine grade, with ladder and manhole"
  );
  const [spec, setSpec] = useState<DesignSpec>(DEFAULT_DESIGN_SPEC);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [lastDesignId, setLastDesignId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [view, setView] = useState<"concept" | "cad">("concept");

  const generate = async () => {
    if (!description.trim()) return;
    setGenerating(true);
    setError("");
    try {
      const res = await fetch("/api/designs/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: description.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not generate design");
        return;
      }
      setSpec(data.spec);
    } catch {
      setError("Network error");
    } finally {
      setGenerating(false);
    }
  };

  const save = async () => {
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/designs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: spec.title,
          config: spec,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not save");
        return;
      }
      if (data.design?.id) {
        setLastDesignId(data.design.id);
        sessionStorage.setItem("synergy_pending_design_id", data.design.id);
      }
    } catch {
      setError("Network error");
    } finally {
      setSaving(false);
    }
  };

  const goToQuote = () => {
    const id =
      lastDesignId ?? sessionStorage.getItem("synergy_pending_design_id");
    router.push(id ? `/portal/quote?designId=${id}` : "/portal/quote");
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
      <div className="glass space-y-4 rounded-xl p-5">
        <div>
          <h3 className="font-semibold text-steel-100">Describe your product</h3>
          <p className="mt-1 text-xs text-steel-500">
            Any stainless fabrication — tanks, frames, pipes, hoppers, enclosures,
            heat exchangers, and more. We build a 3D preview from your text.
          </p>
        </div>

        <div>
          <label htmlFor="design-desc">Product description</label>
          <textarea
            id="design-desc"
            rows={6}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g. Welded 316L hopper, 2.5m diameter, 4m tall, 45° cone bottom, outlet valve..."
          />
        </div>

        <div>
          <p className="mb-2 text-xs text-steel-500">Try an example:</p>
          <div className="flex flex-col gap-1.5">
            {EXAMPLES.map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => setDescription(ex)}
                className="rounded-lg border border-steel-700/50 bg-steel-900/40 px-2 py-1.5 text-left text-xs text-steel-400 hover:border-accent-500/40 hover:text-steel-200"
              >
                {ex}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={generate}
          disabled={generating || !description.trim()}
          className="btn-primary w-full"
        >
          <Sparkles className="h-4 w-4" />
          {generating ? "Generating 3D…" : "Generate 3D from description"}
        </button>

        <button
          type="button"
          onClick={save}
          disabled={saving}
          className="btn-secondary w-full"
        >
          <Save className="h-4 w-4" />
          {saving ? "Saving…" : "Save design"}
        </button>

        <button type="button" onClick={goToQuote} className="btn-ghost w-full text-sm">
          Request quote with this design →
        </button>

        {error && <p className="text-sm text-red-400">{error}</p>}
      </div>

      <div className="glass overflow-hidden rounded-xl">
        <div className="flex border-b border-steel-700/60">
          <button
            type="button"
            onClick={() => setView("concept")}
            className={`px-4 py-2.5 text-sm font-medium transition ${
              view === "concept"
                ? "border-b-2 border-accent-500 text-steel-100"
                : "text-steel-500 hover:text-steel-300"
            }`}
          >
            Concept 3D
          </button>
          <button
            type="button"
            onClick={() => setView("cad")}
            className={`px-4 py-2.5 text-sm font-medium transition ${
              view === "cad"
                ? "border-b-2 border-accent-500 text-steel-100"
                : "text-steel-500 hover:text-steel-300"
            }`}
          >
            CAD (STEP / STL)
          </button>
        </div>
        {view === "concept" ? (
          <>
            <div className="border-b border-steel-700/60 px-4 py-3">
              <p className="font-medium text-steel-100">{spec.title}</p>
              <p className="mt-1 text-xs text-steel-500 line-clamp-2">{spec.description}</p>
              <p className="mt-1 text-xs text-accent-400/90">{specSummary(spec)}</p>
            </div>
            <DesignCanvas spec={spec} />
          </>
        ) : (
          <CadPanel description={description} designId={lastDesignId} />
        )}
      </div>
    </div>
  );
}
