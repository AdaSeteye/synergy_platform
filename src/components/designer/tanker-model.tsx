"use client";

import { useMemo } from "react";

export type TankerConfig = {
  length: number;
  diameter: number;
  material: "304" | "316";
  compartments: number;
  accessories: string[];
};

const MATERIAL_COLORS: Record<string, string> = {
  "304": "#9ca3af",
  "316": "#94a3b8",
};

export function TankerModel({ config }: { config: TankerConfig }) {
  const radius = config.diameter / 2;
  const compartmentWidth = config.length / Math.max(config.compartments, 1);
  const color = MATERIAL_COLORS[config.material] ?? "#9ca3af";

  const baffles = useMemo(() => {
    const items: { x: number; key: number }[] = [];
    for (let i = 1; i < config.compartments; i++) {
      items.push({
        x: -config.length / 2 + i * compartmentWidth,
        key: i,
      });
    }
    return items;
  }, [config.compartments, config.length, compartmentWidth]);

  return (
    <group rotation={[0, 0, Math.PI / 2]}>
      <mesh castShadow receiveShadow>
        <cylinderGeometry args={[radius, radius, config.length, 48, 1, false]} />
        <meshStandardMaterial
          color={color}
          metalness={0.85}
          roughness={0.25}
        />
      </mesh>

      {config.accessories.includes("insulation") && (
        <mesh castShadow>
          <cylinderGeometry
            args={[radius + 0.12, radius + 0.12, config.length, 48, 1, false]}
          />
          <meshStandardMaterial
            color="#d4d4d8"
            metalness={0.1}
            roughness={0.85}
            transparent
            opacity={0.35}
          />
        </mesh>
      )}

      {baffles.map((b) => (
        <mesh key={b.key} position={[b.x, 0, 0]} castShadow>
          <boxGeometry args={[0.08, radius * 1.85, radius * 1.85]} />
          <meshStandardMaterial color="#4b5563" metalness={0.6} roughness={0.4} />
        </mesh>
      ))}

      {config.accessories.includes("ladder") && (
        <mesh position={[0, radius + 0.35, config.length / 2 - 0.5]} castShadow>
          <boxGeometry args={[0.12, 0.7, 1.2]} />
          <meshStandardMaterial color="#374151" metalness={0.5} roughness={0.5} />
        </mesh>
      )}

      {config.accessories.includes("manhole") && (
        <mesh position={[0, radius + 0.15, 0]} castShadow>
          <cylinderGeometry args={[0.25, 0.25, 0.1, 24]} />
          <meshStandardMaterial color="#1f2937" metalness={0.7} roughness={0.3} />
        </mesh>
      )}

      {config.accessories.includes("valves") &&
        [-1, 1].map((side) => (
          <mesh
            key={side}
            position={[0, side * (radius + 0.2), -config.length / 2 + 0.8]}
            castShadow
          >
            <sphereGeometry args={[0.15, 16, 16]} />
            <meshStandardMaterial color="#0ea5e9" metalness={0.8} roughness={0.2} />
          </mesh>
        ))}
    </group>
  );
}
