"use client";

import React, { useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";

interface PortalHaloRingProps {
  progressRef: React.MutableRefObject<number>;
}

export function PortalHaloRing({ progressRef }: PortalHaloRingProps) {
  const outerRef = useRef<THREE.Mesh>(null);
  const innerRef = useRef<THREE.Mesh>(null);
  const groupRef = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    const grp = groupRef.current;
    if (!grp) return;
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const p = progressRef.current;

    // Emerge smoothly in Chapter 5 (Booking Portal Finale: 0.76 -> 1.0)
    const active = THREE.MathUtils.smoothstep(p, 0.74, 0.90);
    const s = THREE.MathUtils.lerp(grp.scale.x, Math.max(0.001, active), dt * 4);
    grp.scale.setScalar(s);
    grp.visible = s > 0.01;

    if (outerRef.current) {
      outerRef.current.rotation.z = t * 0.25;
      outerRef.current.rotation.x = Math.sin(t * 0.4) * 0.16;
    }
    if (innerRef.current) {
      innerRef.current.rotation.z = -t * 0.35;
      innerRef.current.rotation.y = Math.cos(t * 0.45) * 0.22;
    }
  });

  return (
    <group ref={groupRef} position={[0, 0.2, -0.7]}>
      {/* Outer Gold Metallic Halo */}
      <mesh ref={outerRef}>
        <torusGeometry args={[2.15, 0.032, 24, 128]} />
        <meshPhysicalMaterial
          color="#F3D697"
          metalness={0.96}
          roughness={0.12}
          clearcoat={1}
          emissive="#D4AF37"
          emissiveIntensity={0.22}
        />
      </mesh>
      {/* Inner Bright Pink Metallic Ring */}
      <mesh ref={innerRef}>
        <torusGeometry args={[1.82, 0.022, 20, 128]} />
        <meshPhysicalMaterial
          color="#FF85B8"
          metalness={0.86}
          roughness={0.14}
          clearcoat={1}
          iridescence={0.8}
          emissive="#FF6BAE"
          emissiveIntensity={0.25}
        />
      </mesh>
    </group>
  );
}
