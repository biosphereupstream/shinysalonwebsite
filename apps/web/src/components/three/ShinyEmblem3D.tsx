"use client";

import React, { Suspense, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";

export interface EmblemProps {
  progressRef: React.MutableRefObject<number>;
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
  modelUrl?: string;
}

class GLBErrorBoundary extends React.Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { fallback: React.ReactNode; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

function LoadedGLB({ url }: { url: string }) {
  const { scene } = useGLTF(url);
  return <primitive object={scene} />;
}

/**
 * 100% Procedural Sculpted 3D "S" Emblem matching Shiny Salon's iconic logo:
 * - Outer Champagne Gold Metallic calligraphic spine
 * - Braided Bright Pink Metallic silk-hair strands weaving around the S-curve
 * - Pearl-white luminous inner accent filament
 */
export function ProceduralShinyS() {
  const { spineGeo, strandGeos, pearlGeo } = useMemo(() => {
    // Elegant luxury calligraphic "S" curve in 3D space
    const sPoints = [
      new THREE.Vector3(0.72, 1.32, 0.10),
      new THREE.Vector3(0.18, 1.62, 0.18),
      new THREE.Vector3(-0.56, 1.34, 0.08),
      new THREE.Vector3(-0.68, 0.68, -0.06),
      new THREE.Vector3(-0.18, 0.18, 0.14),
      new THREE.Vector3(0.32, -0.22, 0.18),
      new THREE.Vector3(0.72, -0.78, 0.02),
      new THREE.Vector3(0.44, -1.42, -0.10),
      new THREE.Vector3(-0.24, -1.62, -0.06),
      new THREE.Vector3(-0.78, -1.24, 0.08),
    ];
    const baseCurve = new THREE.CatmullRomCurve3(sPoints, false, "catmullrom", 0.5);
    const spineGeo = new THREE.TubeGeometry(baseCurve, 128, 0.145, 24, false);

    // Build 5 braided hair-silk strands helically wrapping the S-curve
    const strandGeos: THREE.TubeGeometry[] = [];
    const frames = baseCurve.computeFrenetFrames(96, false);
    const strandCount = 5;

    for (let s = 0; s < strandCount; s++) {
      const phase = (s / strandCount) * Math.PI * 2;
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 96; i++) {
        const t = i / 96;
        const p = baseCurve.getPointAt(t);
        const normal = frames.normals[i];
        const binormal = frames.binormals[i];
        // Taper braids softly near top and bottom serifs
        const envelope = Math.sin(t * Math.PI);
        const radius = 0.075 + 0.135 * envelope;
        const angle = t * Math.PI * 7.5 + phase;
        const offset = new THREE.Vector3()
          .addScaledVector(normal, Math.cos(angle) * radius)
          .addScaledVector(binormal, Math.sin(angle) * radius);
        pts.push(p.clone().add(offset));
      }
      const strandCurve = new THREE.CatmullRomCurve3(pts);
      strandGeos.push(new THREE.TubeGeometry(strandCurve, 96, 0.044, 12, false));
    }

    // Inner luminous white-metallic silk filament
    const pearlPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 80; i++) {
      const t = i / 80;
      const p = baseCurve.getPointAt(t);
      const normal = frames.normals[Math.min(i, frames.normals.length - 1)];
      pearlPts.push(p.clone().addScaledVector(normal, 0.095 * Math.sin(t * Math.PI)));
    }
    const pearlGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pearlPts), 80, 0.028, 10, false);

    return { spineGeo, strandGeos, pearlGeo };
  }, []);

  return (
    <group>
      {/* Champagne Gold Metallic Structural Spine */}
      <mesh geometry={spineGeo} castShadow receiveShadow>
        <meshPhysicalMaterial
          color="#F0CA78"
          metalness={0.94}
          roughness={0.14}
          clearcoat={1}
          clearcoatRoughness={0.08}
          reflectivity={1}
          emissive="#D4AF37"
          emissiveIntensity={0.08}
        />
      </mesh>

      {/* Braided Bright Pink Metallic Hair-Silk Strands */}
      {strandGeos.map((geo, idx) => (
        <mesh key={idx} geometry={geo} castShadow>
          <meshPhysicalMaterial
            color={idx % 2 === 0 ? "#FF79B4" : "#FFB3D4"}
            metalness={0.82}
            roughness={0.18}
            clearcoat={0.95}
            clearcoatRoughness={0.1}
            iridescence={0.75}
            iridescenceIOR={1.38}
            emissive="#FF5CA2"
            emissiveIntensity={0.09}
          />
        </mesh>
      ))}

      {/* Luminous White Metallic Highlight Filament */}
      <mesh geometry={pearlGeo}>
        <meshPhysicalMaterial
          color="#FFFFFF"
          metalness={0.9}
          roughness={0.08}
          clearcoat={1}
          iridescence={0.5}
        />
      </mesh>
    </group>
  );
}

export function ShinyEmblem3D({ progressRef, pointerRef, modelUrl }: EmblemProps) {
  const groupRef = useRef<THREE.Group>(null);
  const smoothedPointer = useRef({ x: 0, y: 0 });

  useFrame((state, delta) => {
    const grp = groupRef.current;
    if (!grp) return;

    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const p = progressRef.current;

    // Spring-damped pointer tracking (zero React re-renders)
    smoothedPointer.current.x += (pointerRef.current.x - smoothedPointer.current.x) * Math.min(1, dt * 6);
    smoothedPointer.current.y += (pointerRef.current.y - smoothedPointer.current.y) * Math.min(1, dt * 6);

    // Choreographed position across 6 scrollytelling chapters
    let targetX = 0;
    let targetY = Math.sin(t * 1.15) * 0.12;
    let targetZ = 0;
    let targetScale = 1.0;

    if (p < 0.18) {
      // Chapter 1: Hero center-stage
      targetX = 0;
      targetScale = 1.04;
    } else if (p < 0.38) {
      // Chapter 2: Cut & Blow / Hair Treatment — shift right to frame left UI card
      const local = (p - 0.18) / 0.2;
      targetX = THREE.MathUtils.lerp(0, 1.45, THREE.MathUtils.smoothstep(local, 0, 1));
      targetScale = THREE.MathUtils.lerp(1.04, 0.92, local);
    } else if (p < 0.58) {
      // Chapter 3: Keratin Smoothing — glide left to frame right UI card
      const local = (p - 0.38) / 0.2;
      targetX = THREE.MathUtils.lerp(1.45, -1.45, THREE.MathUtils.smoothstep(local, 0, 1));
      targetScale = 0.92;
    } else if (p < 0.78) {
      // Chapter 4: Hair Coloring — dramatic return to right with orbital tilt
      const local = (p - 0.58) / 0.2;
      targetX = THREE.MathUtils.lerp(-1.45, 1.35, THREE.MathUtils.smoothstep(local, 0, 1));
      targetScale = 0.96;
    } else {
      // Chapter 5: Finale Portal — center regal framing
      const local = (p - 0.78) / 0.22;
      targetX = THREE.MathUtils.lerp(1.35, 0, THREE.MathUtils.smoothstep(local, 0, 1));
      targetY += THREE.MathUtils.lerp(0, 0.22, local);
      targetZ = THREE.MathUtils.lerp(0, -0.35, local);
      targetScale = THREE.MathUtils.lerp(0.96, 0.88, local);
    }

    grp.position.x = THREE.MathUtils.lerp(grp.position.x, targetX + smoothedPointer.current.x * 0.22, dt * 4.5);
    grp.position.y = THREE.MathUtils.lerp(grp.position.y, targetY + smoothedPointer.current.y * 0.18, dt * 4.5);
    grp.position.z = THREE.MathUtils.lerp(grp.position.z, targetZ, dt * 4.5);

    const rotY = p * Math.PI * 3.2 + Math.sin(t * 0.6) * 0.22 + smoothedPointer.current.x * 0.45;
    const rotX = -smoothedPointer.current.y * 0.32 + Math.cos(t * 0.5) * 0.08;
    grp.rotation.y = THREE.MathUtils.lerp(grp.rotation.y, rotY, dt * 5);
    grp.rotation.x = THREE.MathUtils.lerp(grp.rotation.x, rotX, dt * 5);

    const curS = grp.scale.x;
    const nextS = THREE.MathUtils.lerp(curS, targetScale, dt * 5);
    grp.scale.setScalar(nextS);
  });

  return (
    <group ref={groupRef}>
      {modelUrl ? (
        <GLBErrorBoundary fallback={<ProceduralShinyS />}>
          <Suspense fallback={<ProceduralShinyS />}>
            <LoadedGLB url={modelUrl} />
          </Suspense>
        </GLBErrorBoundary>
      ) : (
        <ProceduralShinyS />
      )}
    </group>
  );
}
