"use client";

import { useEffect, useState } from "react";
import { Cpu, Download, FileCode2, Loader2 } from "lucide-react";
import { StlViewer } from "@/components/designer/stl-viewer";

type CadState = {
  script: string;
  jobId: string;
  stepUrl?: string;
  stlUrl?: string;
  logs?: string;
};

export function CadPanel({
  description,
  designId,
}: {
  description: string;
  designId: string | null;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [cad, setCad] = useState<CadState | null>(null);
  const [showScript, setShowScript] = useState(false);
  const [saveToDesign, setSaveToDesign] = useState(true);
  const [cadAvailable, setCadAvailable] = useState<boolean | null>(null);
  const [unavailableMsg, setUnavailableMsg] = useState("");

  useEffect(() => {
    fetch("/api/cad/status")
      .then((r) => r.json())
      .then((d: { available: boolean; message?: string }) => {
        setCadAvailable(d.available);
        if (!d.available && d.message) setUnavailableMsg(d.message);
      })
      .catch(() => setCadAvailable(true));
  }, []);

  const generate = async () => {
    if (!description.trim()) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/cad/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          description: description.trim(),
          designId: designId ?? undefined,
          saveToDesign: Boolean(designId && saveToDesign),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "CAD generation failed");
        return;
      }
      setCad({
        script: data.script,
        jobId: data.jobId,
        stepUrl: data.stepUrl,
        stlUrl: data.stlUrl,
        logs: data.logs,
      });
    } catch {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col">
      <div className="border-b border-steel-700/60 px-4 py-3">
        <p className="font-medium text-steel-100">CAD engineering model</p>
        <p className="mt-1 text-xs text-steel-500">
          Prompt → LLM writes build123d (OpenCascade) → STEP + STL for manufacturing
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={generate}
            disabled={
              loading || !description.trim() || cadAvailable === false
            }
            className="btn-primary text-sm"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Cpu className="h-4 w-4" />
            )}
            {loading ? "Running Python CAD…" : "Generate STEP / STL"}
          </button>
          {designId && (
            <label className="flex items-center gap-2 text-xs text-steel-400">
              <input
                type="checkbox"
                checked={saveToDesign}
                onChange={(e) => setSaveToDesign(e.target.checked)}
                className="rounded border-steel-600"
              />
              Attach to saved design
            </label>
          )}
        </div>
        {cadAvailable === false && (
          <div className="mt-3 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-200/90">
            {unavailableMsg ||
              "CAD export is not available on this host. Use Concept 3D or run locally."}
          </div>
        )}
        {error && <p className="mt-2 text-sm text-red-400">{error}</p>}
        {!designId && (
          <p className="mt-2 text-xs text-steel-500">
            Save the design first to store CAD files on the design record.
          </p>
        )}
      </div>

      {cad?.stlUrl && <StlViewer url={cad.stlUrl} />}

      {cad && (
        <div className="space-y-3 border-t border-steel-700/60 p-4">
          <div className="flex flex-wrap gap-2">
            {cad.stepUrl && (
              <a
                href={cad.stepUrl}
                download
                className="btn-secondary inline-flex text-xs"
              >
                <Download className="h-3.5 w-3.5" />
                Download STEP
              </a>
            )}
            {cad.stlUrl && (
              <a
                href={cad.stlUrl}
                download
                className="btn-secondary inline-flex text-xs"
              >
                <Download className="h-3.5 w-3.5" />
                Download STL
              </a>
            )}
            <span className="self-center text-xs text-steel-500">
              Job {cad.jobId}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setShowScript((s) => !s)}
            className="flex items-center gap-1.5 text-xs text-accent-400 hover:text-accent-300"
          >
            <FileCode2 className="h-3.5 w-3.5" />
            {showScript ? "Hide" : "Show"} generated Python script
          </button>
          {showScript && (
            <pre className="max-h-64 overflow-auto rounded-lg bg-steel-950 p-3 text-[11px] leading-relaxed text-steel-300">
              {cad.script}
            </pre>
          )}
          {cad.logs && (
            <details className="text-xs text-steel-500">
              <summary className="cursor-pointer">Execution log</summary>
              <pre className="mt-1 max-h-32 overflow-auto whitespace-pre-wrap rounded bg-steel-950/80 p-2">
                {cad.logs}
              </pre>
            </details>
          )}
        </div>
      )}

      {!cad && !loading && (
        <div className="flex min-h-[280px] items-center justify-center p-8 text-center text-sm text-steel-500">
          <div>
            {cadAvailable === false ? (
              <>
                <p>
                  On Vercel, use the{" "}
                  <strong className="text-steel-300">Concept 3D</strong> tab.
                </p>
                <p className="mt-2 text-xs">
                  STEP/STL needs Python locally:{" "}
                  <code className="text-steel-400">npm run dev</code>
                </p>
              </>
            ) : (
              <>
                <p>Requires Python with build123d installed locally.</p>
                <p className="mt-2 text-xs">
                  <code className="text-steel-400">
                    pip install -r cad-runner/requirements.txt
                  </code>
                </p>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
