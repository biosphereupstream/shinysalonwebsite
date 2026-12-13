"use client";

import React, { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";

interface CrystalDropletsProps {
  progressRef: React.MutableRefObject<number>;
  isMobile?: boolean;
}

export function CrystalDroplets({ progressRef, isMobile = false }: CrystalDropletsProps) {
  const groupRef = useRef<THREE.Group>(null);

  const droplets = useMemo(() => {
    const count = isMobile ? 8 : 16;
    return Array.from({ length: count }).map((_, i) => {
      const angle = (i / count) * Math.PI * 2;
      const radius = 1.65 + (i % 3) * 0.72;
      return {
        x: Math.cos(angle) * radius + 0.6,
        y: ((i % 5) - 2) * 0.75,
        z: Math.sin(angle) * 1.15 - 0.25,
        scale: 0.11 + (i % 4) * 0.045,
        speed: 0.65 + (i % 3) * 0.25,
        phase: i * 1.1,
        isGold: i % 3 === 0,
      };
    });
  }, [isMobile]);

  useFrame((state, delta) => {
    const grp = groupRef.current;
    if (!grp) return;
    const p = progressRef.current;
    const t = state.clock.elapsedTime;
    const dt = Math.min(delta, 0.05);

    // Most prominent during Chapter 2 (Cut & Blow / Hair Treatment: 0.15 -> 0.42)
    const visibility =
      THREE.MathUtils.smoothstep(p, 0.12, 0.24) * (1 - THREE.MathUtils.smoothstep(p, 0.36, 0.52));

    grp.scale.setScalar(THREE.MathUtils.lerp(grp.scale.x, Math.max(0.001, visibility), dt * 5));
    grp.visible = grp.scale.x > 0.01;

    grp.children.forEach((child, i) => {
      const d = droplets[i];
      child.position.y = d.y + Math.sin(t * d.speed + d.phase) * 0.35;
      child.rotation.y = t * 0.5 + d.phase;
      child.rotation.z = Math.sin(t * 0.4 + d.phase) * 0.2;
    });
  });

  return (
    <group ref={groupRef}>
      {droplets.map((d, i) => (
        <mesh key={i} position={[d.x, d.y, d.z]} scale={[d.scale, d.scale * 1.25, d.scale]}>
          <sphereGeometry args={[1, 24, 24]} />
          {d.isGold ? (
            <meshPhysicalMaterial
              color="#FFE6A3"
              metalness={0.9}
              roughness={0.12}
              clearcoat={1}
            />
          ) : (
            <meshPhysicalMaterial
              color="#FFF0F6"
              metalness={0.1}
              roughness={0.05}
              transmission={0.9}
              ior={1.45}
              thickness={0.7}
              iridescence={0.85}
              iridescenceIOR={1.35}
            />
          )}
        </mesh>
      ))}
    </group>
  );
}
