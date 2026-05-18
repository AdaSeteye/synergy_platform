import type { TankerConfig } from "@/components/designer/tanker-model";

export type PartType =
  | "box"
  | "cylinder"
  | "sphere"
  | "cone"
  | "pipe"
  | "torus"
  | "sheet";

export type DesignPart = {
  id: string;
  type: PartType;
  position: [number, number, number];
  rotation?: [number, number, number];
  dimensions: {
    width?: number;
    height?: number;
    depth?: number;
    radius?: number;
    radiusTop?: number;
    radiusBottom?: number;
    length?: number;
    tube?: number;
  };
  material?: "304" | "316" | "accent" | "dark";
  label?: string;
};

export type DesignSpec = {
  version: 2;
  title: string;
  description: string;
  material: "304" | "316";
  parts: DesignPart[];
};

export const DEFAULT_DESIGN_SPEC: DesignSpec = {
  version: 2,
  title: "Custom stainless fabrication",
  description: "Stainless steel assembly",
  material: "316",
  parts: [
    {
      id: "base",
      type: "box",
      position: [0, 0.4, 0],
      dimensions: { width: 2, height: 0.8, depth: 1.2 },
      material: "316",
      label: "Base frame",
    },
    {
      id: "vessel",
      type: "cylinder",
      position: [0, 1.4, 0],
      rotation: [0, 0, Math.PI / 2],
      dimensions: { radius: 0.6, length: 2 },
      material: "316",
      label: "Main vessel",
    },
  ],
};

function isTankerConfig(raw: Record<string, unknown>): raw is TankerConfig {
  return typeof raw.length === "number" && typeof raw.diameter === "number";
}

export function tankerConfigToSpec(config: TankerConfig, description?: string): DesignSpec {
  const radius = config.diameter / 2;
  const compartmentWidth = config.length / Math.max(config.compartments, 1);
  const parts: DesignPart[] = [
    {
      id: "shell",
      type: "cylinder",
      position: [0, radius, 0],
      rotation: [0, 0, Math.PI / 2],
      dimensions: { radius, length: config.length },
      material: config.material,
      label: "Tank shell",
    },
  ];

  for (let i = 1; i < config.compartments; i++) {
    parts.push({
      id: `baffle-${i}`,
      type: "sheet",
      position: [-config.length / 2 + i * compartmentWidth, radius, 0],
      rotation: [0, 0, Math.PI / 2],
      dimensions: { width: 0.08, height: radius * 1.8, depth: radius * 1.8 },
      material: "dark",
      label: "Baffle",
    });
  }

  if (config.accessories.includes("ladder")) {
    parts.push({
      id: "ladder",
      type: "box",
      position: [0, radius + 0.35, config.length / 2 - 0.5],
      dimensions: { width: 0.12, height: 0.7, depth: 1.2 },
      material: "dark",
      label: "Ladder",
    });
  }

  if (config.accessories.includes("manhole")) {
    parts.push({
      id: "manhole",
      type: "cylinder",
      position: [0, radius + 0.12, 0],
      dimensions: { radius: 0.25, length: 0.1 },
      material: "dark",
      label: "Manhole",
    });
  }

  if (config.accessories.includes("valves")) {
    [-1, 1].forEach((side, idx) => {
      parts.push({
        id: `valve-${idx}`,
        type: "sphere",
        position: [0, radius + 0.2 * side, -config.length / 2 + 0.8],
        dimensions: { radius: 0.15 },
        material: "accent",
        label: "Valve",
      });
    });
  }

  if (config.accessories.includes("insulation")) {
    parts.push({
      id: "insulation",
      type: "cylinder",
      position: [0, radius, 0],
      rotation: [0, 0, Math.PI / 2],
      dimensions: { radius: radius + 0.12, length: config.length },
      material: "304",
      label: "Insulation",
    });
  }

  return {
    version: 2,
    title: `${config.compartments}-compartment tanker`,
    description:
      description ??
      `${config.length}m × Ø${config.diameter}m ${config.material} tanker`,
    material: config.material,
    parts,
  };
}

function normalizePart(raw: Partial<DesignPart>, index: number): DesignPart {
  const type = (raw.type ?? "box") as PartType;
  return {
    id: raw.id ?? `part-${index}`,
    type,
    position: raw.position ?? [0, 0, 0],
    rotation: raw.rotation,
    dimensions: raw.dimensions ?? { width: 1, height: 1, depth: 1 },
    material: raw.material ?? "316",
    label: raw.label,
  };
}

export function normalizeDesignSpec(raw: Partial<DesignSpec>): DesignSpec {
  const parts = (raw.parts ?? []).map(normalizePart);
  return {
    version: 2,
    title: raw.title ?? "Custom design",
    description: raw.description ?? raw.title ?? "Custom fabrication",
    material: raw.material === "304" ? "304" : "316",
    parts: parts.length > 0 ? parts : DEFAULT_DESIGN_SPEC.parts,
  };
}

export function parseStoredDesign(json: string): DesignSpec {
  try {
    const raw = JSON.parse(json) as Record<string, unknown>;
    if (raw.version === 2 && Array.isArray(raw.parts)) {
      return normalizeDesignSpec(raw as Partial<DesignSpec>);
    }
    if (isTankerConfig(raw)) {
      return tankerConfigToSpec(raw);
    }
    if (typeof raw.description === "string") {
      return normalizeDesignSpec({
        version: 2,
        title: String(raw.title ?? "Custom design"),
        description: raw.description,
        material: raw.material === "304" ? "304" : "316",
        parts: Array.isArray(raw.parts)
          ? (raw.parts as DesignPart[])
          : DEFAULT_DESIGN_SPEC.parts,
      });
    }
  } catch {
    /* fall through */
  }
  return DEFAULT_DESIGN_SPEC;
}

export function specSummary(spec: DesignSpec): string {
  const types = [...new Set(spec.parts.map((p) => p.type))];
  return `${spec.parts.length} part(s): ${types.join(", ")} · ${spec.material} SS`;
}

export function specBounds(spec: DesignSpec) {
  let minY = 0;
  let maxY = 1;
  for (const p of spec.parts) {
    const y = p.position[1];
    const h =
      p.dimensions.height ??
      (p.dimensions.radius != null ? p.dimensions.radius * 2 : undefined) ??
      p.dimensions.length ??
      1;
    minY = Math.min(minY, y - h / 2);
    maxY = Math.max(maxY, y + h / 2);
  }
  return { minY, maxY, centerY: (minY + maxY) / 2 };
}
