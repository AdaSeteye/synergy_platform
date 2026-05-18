"use client";

import type { DesignPart, DesignSpec } from "@/lib/design-spec";
import { specBounds } from "@/lib/design-spec";

const COLORS: Record<string, string> = {
  "304": "#9ca3af",
  "316": "#94a3b8",
  accent: "#0ea5e9",
  dark: "#374151",
};

function PartMesh({ part }: { part: DesignPart }) {
  const color = COLORS[part.material ?? "316"] ?? COLORS["316"];
  const metalness = part.material === "accent" ? 0.7 : 0.82;
  const roughness = part.material === "accent" ? 0.25 : 0.3;
  const pos = part.position;
  const rot = part.rotation ?? [0, 0, 0];
  const d = part.dimensions;

  const mat = (
    <meshStandardMaterial color={color} metalness={metalness} roughness={roughness} />
  );

  switch (part.type) {
    case "sphere":
      return (
        <mesh position={pos} rotation={rot} castShadow receiveShadow>
          <sphereGeometry args={[d.radius ?? 0.5, 32, 32]} />
          {mat}
        </mesh>
      );
    case "cylinder":
    case "pipe": {
      const radius =
        part.type === "pipe"
          ? (d.tube ?? 0.1) / 2
          : (d.radius ?? 0.5);
      const len = d.length ?? 1;
      return (
        <mesh position={pos} rotation={rot} castShadow receiveShadow>
          <cylinderGeometry args={[radius, radius, len, 32]} />
          {mat}
        </mesh>
      );
    }
    case "cone":
      return (
        <mesh position={pos} rotation={rot} castShadow receiveShadow>
          <coneGeometry
            args={[
              d.radiusBottom ?? d.radius ?? 0.5,
              d.height ?? 1,
              32,
            ]}
          />
          {mat}
        </mesh>
      );
    case "torus":
      return (
        <mesh position={pos} rotation={rot} castShadow receiveShadow>
          <torusGeometry
            args={[
              d.radius ?? 0.5,
              d.tube ?? 0.08,
              24,
              48,
            ]}
          />
          {mat}
        </mesh>
      );
    case "sheet": {
      const w = d.width ?? 1;
      const h = d.height ?? 0.05;
      const dep = d.depth ?? 1;
      return (
        <mesh position={pos} rotation={rot} castShadow receiveShadow>
          <boxGeometry args={[w, h, dep]} />
          {mat}
        </mesh>
      );
    }
    case "box":
    default:
      return (
        <mesh position={pos} rotation={rot} castShadow receiveShadow>
          <boxGeometry
            args={[d.width ?? 1, d.height ?? 1, d.depth ?? d.length ?? 1]}
          />
          {mat}
        </mesh>
      );
  }
}

export function SceneModel({ spec }: { spec: DesignSpec }) {
  const { minY } = specBounds(spec);

  return (
    <group>
      {spec.parts.map((part) => (
        <PartMesh key={part.id} part={part} />
      ))}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, minY - 0.01, 0]} receiveShadow>
        <planeGeometry args={[24, 24]} />
        <meshStandardMaterial color="#1a2332" metalness={0.2} roughness={0.9} />
      </mesh>
    </group>
  );
}
