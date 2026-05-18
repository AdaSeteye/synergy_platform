"use client";

import { Suspense } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, Environment, ContactShadows } from "@react-three/drei";
import * as THREE from "three";
import type { DesignSpec } from "@/lib/design-spec";
import { specBounds } from "@/lib/design-spec";
import { SceneModel } from "@/components/designer/scene-model";

export function DesignCanvas({ spec }: { spec: DesignSpec }) {
  const { centerY } = specBounds(spec);

  return (
    <div className="h-[min(420px,55vh)] bg-gradient-to-b from-steel-900 to-steel-950">
      <Suspense
        fallback={
          <div className="flex h-full items-center justify-center text-steel-500">
            Loading 3D preview…
          </div>
        }
      >
        <Canvas
          shadows
          camera={{ position: [5, centerY + 2, 7], fov: 45 }}
          onCreated={({ gl }) => {
            gl.toneMapping = THREE.ACESFilmicToneMapping;
          }}
        >
          <ambientLight intensity={0.5} />
          <directionalLight position={[10, 14, 8]} intensity={1.15} castShadow />
          <SceneModel spec={spec} />
          <ContactShadows position={[0, 0, 0]} opacity={0.35} scale={20} />
          <Environment preset="city" />
          <OrbitControls
            enablePan
            minDistance={2}
            maxDistance={28}
            target={[0, centerY, 0]}
          />
        </Canvas>
      </Suspense>
    </div>
  );
}

function motion({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={className}>{children}</div>;
}
