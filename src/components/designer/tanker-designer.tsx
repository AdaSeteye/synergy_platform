"use client";

import { Suspense, useState } from "react";
import { useRouter } from "next/navigation";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, Environment, ContactShadows } from "@react-three/drei";
import * as THREE from "three";
import {
  TankerModel,
  type TankerConfig,
} from "@/components/designer/tanker-model";

export type { TankerConfig };

function Scene({ config }: { config: TankerConfig }) {
  return (
    <>
      <ambientLight intensity={0.45} />
      <directionalLight position={[8, 12, 6]} intensity={1.2} castShadow />
      <TankerModel config={config} />
      <ContactShadows position={[0, -config.diameter / 2 - 0.2, 0]} opacity={0.4} />
      <Environment preset="city" />
      <OrbitControls enablePan minDistance={4} maxDistance={20} target={[0, 0, 0]} />
    </>
  );
}

export function TankerDesigner({
  initial,
}: {
  initial?: Partial<TankerConfig>;
}) {
  const router = useRouter();
  const [config, setConfig] = useState<TankerConfig>({
    length: initial?.length ?? 8,
    diameter: initial?.diameter ?? 2.4,
    material: initial?.material ?? "316",
    compartments: initial?.compartments ?? 3,
    accessories: initial?.accessories ?? ["ladder", "manhole"],
  });
  const [saving, setSaving] = useState(false);
  const [lastDesignId, setLastDesignId] = useState<string | null>(null);

  const toggleAccessory = (key: string) => {
    setConfig((c) => ({
      ...c,
      accessories: c.accessories.includes(key)
        ? c.accessories.filter((a) => a !== key)
        : [...c.accessories, key],
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/designs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: `${config.compartments}-Compartment Tanker`,
          config,
        }),
      });
      const data = await res.json();
      if (res.ok && data.design?.id) {
        setLastDesignId(data.design.id);
        if (typeof window !== "undefined") {
          sessionStorage.setItem("synergy_pending_design_id", data.design.id);
        }
      }
    } finally {
      setSaving(false);
    }
  };

  const goToQuote = () => {
    const id =
      lastDesignId ??
      (typeof window !== "undefined"
        ? sessionStorage.getItem("synergy_pending_design_id")
        : null);
    router.push(id ? `/portal/quote?designId=${id}` : "/portal/quote");
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
      <div className="glass space-y-5 rounded-xl p-5">
        <h3 className="font-semibold text-steel-100">Configuration</h3>

        <div>
          <label>Length (m): {config.length}</label>
          <input
            type="range"
            min={4}
            max={14}
            step={0.5}
            value={config.length}
            onChange={(e) =>
              setConfig((c) => ({ ...c, length: parseFloat(e.target.value) }))
            }
          />
        </div>

        <div>
          <label>Diameter (m): {config.diameter}</label>
          <input
            type="range"
            min={1.5}
            max={3.5}
            step={0.1}
            value={config.diameter}
            onChange={(e) =>
              setConfig((c) => ({ ...c, diameter: parseFloat(e.target.value) }))
            }
          />
        </div>

        <div>
          <label>Material</label>
          <select
            value={config.material}
            onChange={(e) =>
              setConfig((c) => ({
                ...c,
                material: e.target.value as TankerConfig["material"],
              }))
            }
          >
            <option value="304">304 Stainless</option>
            <option value="316">316 Marine Grade</option>
          </select>
        </div>

        <div>
          <label>Compartments: {config.compartments}</label>
          <input
            type="range"
            min={1}
            max={6}
            step={1}
            value={config.compartments}
            onChange={(e) =>
              setConfig((c) => ({
                ...c,
                compartments: parseInt(e.target.value, 10),
              }))
            }
          />
        </div>

        <div>
          <label className="mb-2">Accessories</label>
          <div className="flex flex-wrap gap-2">
            {["ladder", "manhole", "valves", "insulation"].map((acc) => (
              <button
                key={acc}
                type="button"
                onClick={() => toggleAccessory(acc)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                  config.accessories.includes(acc)
                    ? "bg-accent-500/20 text-accent-300 ring-1 ring-accent-500/50"
                    : "bg-steel-800 text-steel-400 hover:bg-steel-700"
                }`}
              >
                {acc}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="btn-primary w-full"
        >
          {saving ? "Saving…" : "Save design"}
        </button>
        <button type="button" onClick={goToQuote} className="btn-secondary w-full">
          Request quote with this design
        </button>
        {lastDesignId && (
          <p className="text-center text-xs text-emerald-400">
            Design saved — ready for quoting
          </p>
        )}
      </div>

      <div className="glass overflow-hidden rounded-xl">
        <div className="border-b border-steel-700/60 px-4 py-3 text-sm text-steel-400">
          Live 3D preview — drag to rotate
        </div>
        <div className="h-[420px] bg-gradient-to-b from-steel-900 to-steel-950">
          <Suspense
            fallback={
              <div className="flex h-full items-center justify-center text-steel-500">
                Loading 3D viewer…
              </div>
            }
          >
            <Canvas
              shadows
              camera={{ position: [6, 4, 8], fov: 45 }}
              onCreated={({ gl }) => {
                gl.toneMapping = THREE.ACESFilmicToneMapping;
              }}
            >
              <Scene config={config} />
            </Canvas>
          </Suspense>
        </div>
      </div>
    </div>
  );
}
