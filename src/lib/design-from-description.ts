import OpenAI from "openai";
import {
  DEFAULT_DESIGN_SPEC,
  normalizeDesignSpec,
  tankerConfigToSpec,
  type DesignSpec,
} from "@/lib/design-spec";
import type { TankerConfig } from "@/components/designer/tanker-model";

const SYSTEM = `You convert product descriptions for a stainless steel manufacturing company into a 3D scene JSON.

Return ONLY valid JSON matching this schema:
{
  "version": 2,
  "title": "short name",
  "description": "original or summarized description",
  "material": "304" or "316",
  "parts": [
    {
      "id": "unique-id",
      "type": "box" | "cylinder" | "sphere" | "cone" | "pipe" | "torus" | "sheet",
      "position": [x, y, z],
      "rotation": [rx, ry, rz] (optional, radians),
      "dimensions": {
        "width", "height", "depth", "radius", "radiusTop", "radiusBottom", "length", "tube"
      },
      "material": "304" | "316" | "accent" | "dark" (optional),
      "label": "optional part name"
    }
  ]
}

Rules:
- Use meters for real-world scale. Typical parts 0.1–12m.
- Y is up. Build plausible assemblies (tanks, frames, pipe runs, hoppers, platforms, heat exchangers, enclosures).
- Use multiple parts rather than one generic shape when the description implies structure.
- For pipe runs use type "pipe" with length and tube (outer diameter).
- For flat panels use "sheet" (thin box).
- Default material "316" unless 304 is specified.`;

function parseDims(desc: string) {
  const num = (re: RegExp, fallback: number) => {
    const m = desc.match(re);
    return m ? parseFloat(m[1]) : fallback;
  };
  return {
    length: num(/(\d+(?:\.\d+)?)\s*m(?:eter)?s?\s*(?:long|length|l\b)/i, 0),
    width: num(/(\d+(?:\.\d+)?)\s*m(?:eter)?s?\s*(?:wide|width|w\b)/i, 0),
    height: num(/(\d+(?:\.\d+)?)\s*m(?:eter)?s?\s*(?:high|height|tall|h\b)/i, 0),
    diameter: num(/(?:diameter|ø|dia\.?)\s*(\d+(?:\.\d+)?)\s*m?/i, 0),
    radius: num(/radius\s*(\d+(?:\.\d+)?)/i, 0),
  };
}

function ruleBasedDesign(description: string): DesignSpec {
  const d = description.toLowerCase();
  const material: "304" | "316" = d.includes("304") ? "304" : "316";
  const dims = parseDims(d);

  const length =
    dims.length || (d.includes("tanker") ? 8 : d.includes("pipe") ? 6 : 2);
  const width = dims.width || (d.includes("platform") ? 3 : 2);
  const height = dims.height || (d.includes("hopper") ? 3 : 1.5);
  const diameter =
    dims.diameter ||
    (dims.radius ? dims.radius * 2 : 0) ||
    (d.includes("tank") || d.includes("vessel") ? 2.4 : 1);

  // Multi-pipe rack / manifold
  if (
    (d.includes("pipe") || d.includes("piping") || d.includes("manifold")) &&
    !d.includes("tanker")
  ) {
    const pipeCount = parseInt(d.match(/(\d+)\s*pipes?/)?.[1] ?? "4", 10);
    const pipeLen = length || 5;
    const parts = Array.from({ length: Math.min(pipeCount, 8) }, (_, i) => ({
      id: `pipe-${i}`,
      type: "pipe" as const,
      position: [0, 0.15 + i * 0.35, (i - pipeCount / 2) * 0.5] as [
        number,
        number,
        number,
      ],
      rotation: [0, 0, Math.PI / 2] as [number, number, number],
      dimensions: { length: pipeLen, tube: 0.12 },
      material,
      label: `Pipe ${i + 1}`,
    }));
    return normalizeDesignSpec({
      version: 2,
      title: "Pipe assembly",
      description,
      material,
      parts,
    });
  }

  // Frame / platform / support structure
  if (
    d.includes("frame") ||
    d.includes("platform") ||
    d.includes("support") ||
    d.includes("rack") ||
    d.includes("structure")
  ) {
    return normalizeDesignSpec({
      version: 2,
      title: "Steel frame structure",
      description,
      material,
      parts: [
        {
          id: "base",
          type: "box",
          position: [0, 0.1, 0],
          dimensions: { width, height: 0.2, depth: width * 0.8 },
          material,
          label: "Base",
        },
        {
          id: "col-1",
          type: "box",
          position: [-width / 2 + 0.1, height / 2, -width / 3],
          dimensions: { width: 0.15, height, depth: 0.15 },
          material,
          label: "Column",
        },
        {
          id: "col-2",
          type: "box",
          position: [width / 2 - 0.1, height / 2, -width / 3],
          dimensions: { width: 0.15, height, depth: 0.15 },
          material,
          label: "Column",
        },
        {
          id: "col-3",
          type: "box",
          position: [-width / 2 + 0.1, height / 2, width / 3],
          dimensions: { width: 0.15, height, depth: 0.15 },
          material,
          label: "Column",
        },
        {
          id: "col-4",
          type: "box",
          position: [width / 2 - 0.1, height / 2, width / 3],
          dimensions: { width: 0.15, height, depth: 0.15 },
          material,
          label: "Column",
        },
        {
          id: "beam",
          type: "box",
          position: [0, height - 0.1, 0],
          dimensions: { width, height: 0.12, depth: 0.12 },
          material,
          label: "Top beam",
        },
      ],
    });
  }

  // Hopper / cone-bottom tank
  if (d.includes("hopper") || d.includes("cone bottom") || d.includes("conical")) {
    const r = diameter / 2;
    return normalizeDesignSpec({
      version: 2,
      title: "Hopper vessel",
      description,
      material,
      parts: [
        {
          id: "cylinder",
          type: "cylinder",
          position: [0, r + height * 0.4, 0],
          dimensions: { radius: r, length: height * 0.7 },
          material,
          label: "Cylindrical section",
        },
        {
          id: "cone",
          type: "cone",
          position: [0, r * 0.35, 0],
          rotation: [Math.PI, 0, 0],
          dimensions: {
            radiusBottom: r,
            radiusTop: 0.15,
            height: height * 0.35,
          },
          material,
          label: "Cone bottom",
        },
      ],
    });
  }

  // Rectangular tank / box vessel / cabinet
  if (
    d.includes("rectangular") ||
    d.includes("box tank") ||
    d.includes("enclosure") ||
    d.includes("cabinet") ||
    d.includes("housing")
  ) {
    return normalizeDesignSpec({
      version: 2,
      title: "Rectangular vessel",
      description,
      material,
      parts: [
        {
          id: "body",
          type: "box",
          position: [0, height / 2, 0],
          dimensions: { width, height, depth: length || width * 0.8 },
          material,
          label: "Main body",
        },
      ],
    });
  }

  // Sphere tank
  if (d.includes("sphere") || d.includes("spherical")) {
    const r = diameter / 2;
    return normalizeDesignSpec({
      version: 2,
      title: "Spherical tank",
      description,
      material,
      parts: [
        {
          id: "sphere",
          type: "sphere",
          position: [0, r, 0],
          dimensions: { radius: r },
          material,
          label: "Sphere",
        },
      ],
    });
  }

  // Heat exchanger / multiple cylinders
  if (d.includes("heat exchanger") || d.includes("tube bundle")) {
    const count = parseInt(d.match(/(\d+)\s*tubes?/)?.[1] ?? "5", 10);
    const parts: import("@/lib/design-spec").DesignPart[] = Array.from(
      { length: Math.min(count, 7) },
      (_, i) => ({
        id: `tube-${i}`,
        type: "cylinder" as const,
        position: [0, 0.5, (i - count / 2) * 0.25] as [number, number, number],
        rotation: [0, 0, Math.PI / 2] as [number, number, number],
        dimensions: { radius: 0.08, length: length || 3 },
        material,
        label: `Tube ${i + 1}`,
      })
    );
    parts.unshift({
      id: "shell",
      type: "cylinder",
      position: [0, 0.5, 0],
      rotation: [0, 0, Math.PI / 2],
      dimensions: { radius: 0.55, length: (length || 3) + 0.4 },
      material: "dark",
      label: "Shell",
    });
    return normalizeDesignSpec({
      version: 2,
      title: "Heat exchanger",
      description,
      material,
      parts,
    });
  }

  // Sheet / plate stack
  if (d.includes("sheet") || d.includes("plate stack") || d.includes("plates")) {
    const count = parseInt(d.match(/(\d+)\s*plates?/)?.[1] ?? "3", 10);
    const parts = Array.from({ length: Math.min(count, 6) }, (_, i) => ({
      id: `plate-${i}`,
      type: "sheet" as const,
      position: [0, 0.05 + i * 0.12, 0] as [number, number, number],
      dimensions: { width: 2, height: 0.02, depth: 1 },
      material,
      label: `Plate ${i + 1}`,
    }));
    return normalizeDesignSpec({
      version: 2,
      title: "Sheet assembly",
      description,
      material,
      parts,
    });
  }

  // Default tanker-style but from description
  const compartments = parseInt(
    d.match(/(\d+)\s*[- ]?compartment/)?.[1] ?? "1",
    10
  );
  const tanker: TankerConfig = {
    length: length || 8,
    diameter: diameter || 2.4,
    material,
    compartments: Math.min(6, Math.max(1, compartments)),
    accessories: [],
  };
  if (d.includes("ladder")) tanker.accessories.push("ladder");
  if (d.includes("manhole")) tanker.accessories.push("manhole");
  if (d.includes("valve")) tanker.accessories.push("valves");
  if (d.includes("insulation")) tanker.accessories.push("insulation");

  if (
    d.includes("tanker") ||
    d.includes("tank") ||
    d.includes("vessel") ||
    d.includes("cylind")
  ) {
    return tankerConfigToSpec(tanker, description);
  }

  // Generic custom assembly from keywords
  return normalizeDesignSpec({
    version: 2,
    title: description.slice(0, 48) || "Custom design",
    description,
    material,
    parts: [
      {
        id: "main",
        type: d.includes("round") ? "cylinder" : "box",
        position: [0, height / 2, 0],
        rotation: d.includes("round") ? [0, 0, Math.PI / 2] : undefined,
        dimensions: d.includes("round")
          ? { radius: diameter / 2, length: length || 2 }
          : { width, height, depth: length || width },
        material,
        label: "Main body",
      },
      {
        id: "detail",
        type: "sphere",
        position: [width / 2, height, 0],
        dimensions: { radius: 0.12 },
        material: "accent",
        label: "Fitting",
      },
    ],
  });
}

export async function generateDesignFromDescription(
  description: string
): Promise<DesignSpec> {
  const trimmed = description.trim();
  if (!trimmed) return DEFAULT_DESIGN_SPEC;

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return ruleBasedDesign(trimmed);
  }

  try {
    const openai = new OpenAI({ apiKey });
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: SYSTEM },
        {
          role: "user",
          content: `Design this stainless steel product:\n\n${trimmed}`,
        },
      ],
      response_format: { type: "json_object" },
      temperature: 0.5,
      max_tokens: 2000,
    });

    const text = completion.choices[0]?.message?.content;
    if (!text) return ruleBasedDesign(trimmed);

    const parsed = JSON.parse(text) as Partial<DesignSpec>;
    return normalizeDesignSpec({
      ...parsed,
      description: parsed.description ?? trimmed,
    });
  } catch {
    return ruleBasedDesign(trimmed);
  }
}
