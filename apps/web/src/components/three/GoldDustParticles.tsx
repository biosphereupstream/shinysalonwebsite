"use client";

import React, { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";

interface GoldDustParticlesProps {
  progressRef: React.MutableRefObject<number>;
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
  isMobile?: boolean;
}

export function GoldDustParticles({ progressRef, pointerRef, isMobile = false }: GoldDustParticlesProps) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const particles = useMemo(() => {
    const count = isMobile ? 85 : 210;
    return Array.from({ length: count }).map((_, i) => {
      // Deterministic pseudo-random distribution for clean hydration
      const s1 = Math.sin(i * 12.9898) * 43758.5453;
      const s2 = Math.sin(i * 78.233) * 43758.5453;
      const s3 = Math.sin(i * 39.425) * 43758.5453;
      const r1 = s1 - Math.floor(s1);
      const r2 = s2 - Math.floor(s2);
      const r3 = s3 - Math.floor(s3);
      return {
        x: (r1 - 0.5) * 11,
        y: (r2 - 0.5) * 7,
        z: (r3 - 0.5) * 6 - 0.8,
        scale: 0.016 + (i % 5) * 0.008,
        speed: 0.25 + r2 * 0.6,
        phase: r1 * Math.PI * 2,
      };
    });
  }, [isMobile]);

  useFrame((state) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const t = state.clock.elapsedTime;
    const p = progressRef.current;
    const vortex = THREE.MathUtils.smoothstep(p, 0.55, 0.74) * (1 - THREE.MathUtils.smoothstep(p, 0.82, 0.96));
    const px = pointerRef.current.x * 2.5;
    const py = pointerRef.current.y * 1.5;

    for (let i = 0; i < particles.length; i++) {
      const pt = particles[i];
      let x = pt.x + Math.sin(t * pt.speed + pt.phase) * 0.25;
      let y = pt.y + Math.cos(t * pt.speed * 0.85 + pt.phase) * 0.25;
      const z = pt.z + Math.sin(t * 0.5 + pt.phase) * 0.2;

      // Subtle swirl during Chapter 4 (Hair Coloring)
      if (vortex > 0.01) {
        const ang = vortex * (t * 0.65 + pt.phase * 0.2);
        const cosA = Math.cos(ang);
        const sinA = Math.sin(ang);
        const nx = x * cosA - y * sinA;
        const ny = x * sinA + y * cosA;
        x = THREE.MathUtils.lerp(x, nx, vortex * 0.5);
        y = THREE.MathUtils.lerp(y, ny, vortex * 0.5);
      }

      // Gentle magnetic shimmer repulsion near pointer
      const dx = x - px;
      const dy = y - py;
      const distSq = dx * dx + dy * dy;
      if (distSq < 2.2) {
        const push = (2.2 - distSq) * 0.12;
        x += dx * push;
        y += dy * push;
      }

      const twinkle = 0.65 + 0.55 * Math.sin(t * 2.4 + pt.phase);
      dummy.position.set(x, y, z);
      dummy.scale.setScalar(pt.scale * twinkle);
      dummy.rotation.set(t * 0.4 + pt.phase, t * 0.5, 0);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, particles.length]}>
      <octahedronGeometry args={[1, 0]} />
      <meshPhysicalMaterial
        color="#F6DA9C"
        metalness={0.95}
        roughness={0.1}
        emissive="#FF85B8"
        emissiveIntensity={0.28}
      />
    </instancedMesh>
  );
}
