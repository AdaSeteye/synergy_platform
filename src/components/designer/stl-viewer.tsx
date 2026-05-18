"use client";

import { Suspense, useEffect, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, Environment, Center } from "@react-three/drei";
import { STLLoader } from "three/examples/jsm/loaders/STLLoader.js";
import * as THREE from "three";

function StlMeshLoaded({ url }: { url: string }) {
  const [geo, setGeo] = useState<THREE.BufferGeometry | null>(null);

  useEffect(() => {
    const loader = new STLLoader();
    loader.load(
      url,
      (g) => {
        g.center();
        g.computeVertexNormals();
        setGeo(g);
      },
      undefined,
      () => setGeo(null)
    );
  }, [url]);

  if (!geo) return null;

  return (
    <mesh geometry={geo} castShadow receiveShadow>
      <meshStandardMaterial color="#94a3b8" metalness={0.88} roughness={0.22} />
    </mesh>
  );
}

export function StlViewer({ url }: { url: string }) {
  return (
    <div className="h-[min(420px,55vh)] bg-gradient-to-b from-steel-900 to-steel-950">
      <Suspense
        fallback={
          <div className="flex h-full items-center justify-center text-steel-500">
            Loading CAD model…
          </div>
        }
      >
        <Canvas
          camera={{ position: [3, 2, 4], fov: 45 }}
          onCreated={({ gl }) => {
            gl.toneMapping = THREE.ACESFilmicToneMapping;
          }}
        >
          <ambientLight intensity={0.45} />
          <directionalLight position={[8, 12, 6]} intensity={1.2} castShadow />
          <Center>
            <StlMeshLoaded url={url} />
          </Center>
          <Environment preset="warehouse" />
          <OrbitControls makeDefault minDistance={0.5} maxDistance={50} />
        </Canvas>
      </Suspense>
    </div>
  );
}
