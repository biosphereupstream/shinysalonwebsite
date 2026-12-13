"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer, ContactShadows } from "@react-three/drei";
import { ShinyEmblem3D } from "./ShinyEmblem3D";
import { SilkHairRibbons } from "./SilkHairRibbons";
import { CrystalDroplets } from "./CrystalDroplets";
import { GoldDustParticles } from "./GoldDustParticles";
import { PortalHaloRing } from "./PortalHaloRing";

interface ShinyStage3DProps {
  progressRef: React.MutableRefObject<number>;
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
  introDone: boolean;
  onReady?: () => void;
  modelUrl?: string;
}

class WebGLErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="fixed inset-0 -z-0 bg-gradient-to-br from-[#FFFFFF] via-[#FFE6F1] to-[#FFF2D4]" />
      );
    }
    return this.props.children;
  }
}

function CameraRig({
  progressRef,
  pointerRef,
  introDone,
}: {
  progressRef: React.MutableRefObject<number>;
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
  introDone: boolean;
}) {
  const pushInZ = useRef(8.4);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const p = progressRef.current;

    // Chapter 0 intro dolly-in (8.4 -> 4.8)
    const targetIntroZ = introDone ? 4.8 : 7.6;
    pushInZ.current = THREE.MathUtils.lerp(pushInZ.current, targetIntroZ, dt * 2.4);

    // Choreographed camera rails across Chapters 1–5
    let targetX = pointerRef.current.x * 0.28;
    let targetY = pointerRef.current.y * 0.2;
    let targetZ = pushInZ.current;

    if (p >= 0.18 && p < 0.38) {
      // Chapter 2: Cut & Blow / Hair Treatment — gentle intimate close-up
      targetZ = 4.45;
      targetY += 0.12;
    } else if (p >= 0.38 && p < 0.58) {
      // Chapter 3: Keratin Smoothing — sleek macro tracking view
      targetZ = 4.15;
      targetX -= 0.25;
    } else if (p >= 0.58 && p < 0.78) {
      // Chapter 4: Hair Coloring — wide orbital sweep
      const local = (p - 0.58) / 0.2;
      targetX += Math.sin(local * Math.PI) * 0.65;
      targetZ = 4.55;
    } else if (p >= 0.78) {
      // Chapter 5: Finale Booking Portal — majestic pull-back
      const local = (p - 0.78) / 0.22;
      targetZ = THREE.MathUtils.lerp(4.55, 5.4, local);
      targetY += 0.15;
    }

    state.camera.position.x = THREE.MathUtils.lerp(state.camera.position.x, targetX, dt * 3.5);
    state.camera.position.y = THREE.MathUtils.lerp(state.camera.position.y, targetY, dt * 3.5);
    state.camera.position.z = THREE.MathUtils.lerp(state.camera.position.z, targetZ, dt * 3.5);
    state.camera.lookAt(0, 0, 0);
  });

  return null;
}

function StudioScene({
  progressRef,
  pointerRef,
  introDone,
  isMobile,
  onReady,
  modelUrl,
}: ShinyStage3DProps & { isMobile: boolean }) {
  useEffect(() => {
    onReady?.();
  }, [onReady]);

  return (
    <>
      <color attach="background" args={["#FFF9FB"]} />
      <fog attach="fog" args={["#FFF7FA", 6.5, 16]} />

      {/* Luminous Bright Metallic Studio Lighting */}
      <ambientLight intensity={1.15} color="#FFFFFF" />
      <directionalLight position={[4, 6, 5]} intensity={1.8} color="#FFF8E8" />
      <directionalLight position={[-5, 2, 4]} intensity={1.25} color="#FFD4E7" />
      <pointLight position={[0, -3, 3]} intensity={1.1} color="#FFE6A3" />

      {/* 100% Procedural Studio Environment Softboxes (White, Bright Pink, Champagne Gold) */}
      <Environment resolution={256} frames={1}>
        <Lightformer
          form="rect"
          intensity={3.0}
          color="#FFFFFF"
          position={[0, 5, 3]}
          rotation={[Math.PI / 3, 0, 0]}
          scale={[12, 6, 1]}
        />
        <Lightformer
          form="rect"
          intensity={2.6}
          color="#FF9CC8"
          position={[-6, 1, 2]}
          rotation={[0, Math.PI / 2.5, 0]}
          scale={[8, 6, 1]}
        />
        <Lightformer
          form="rect"
          intensity={2.8}
          color="#FFE6A3"
          position={[6, 1, 2]}
          rotation={[0, -Math.PI / 2.5, 0]}
          scale={[8, 6, 1]}
        />
        <Lightformer
          form="ring"
          intensity={1.8}
          color="#FFFFFF"
          position={[0, 0, -5]}
          scale={8}
        />
      </Environment>

      <CameraRig progressRef={progressRef} pointerRef={pointerRef} introDone={introDone} />

      <ShinyEmblem3D progressRef={progressRef} pointerRef={pointerRef} modelUrl={modelUrl} />
      <SilkHairRibbons progressRef={progressRef} pointerRef={pointerRef} isMobile={isMobile} />
      <CrystalDroplets progressRef={progressRef} isMobile={isMobile} />
      <GoldDustParticles progressRef={progressRef} pointerRef={pointerRef} isMobile={isMobile} />
      <PortalHaloRing progressRef={progressRef} />

      <ContactShadows
        position={[0, -2.35, 0]}
        opacity={0.22}
        scale={10}
        blur={2.8}
        far={4.5}
        color="#D97AA5"
      />
    </>
  );
}

export function ShinyStage3D(props: ShinyStage3DProps) {
  const [isMobile, setIsMobile] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener("resize", check);
    setReducedMotion(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    return () => window.removeEventListener("resize", check);
  }, []);

  if (reducedMotion) {
    return (
      <div
        aria-hidden
        className="fixed inset-0 z-0 bg-gradient-to-br from-[#FFFFFF] via-[#FFE4F0] to-[#FFF2D4]"
      />
    );
  }

  return (
    <WebGLErrorBoundary>
      <div className="fixed inset-0 z-0 pointer-events-none">
        <Canvas
          dpr={isMobile ? [1, 1.4] : [1, 2]}
          camera={{ position: [0, 0, 8.4], fov: 42, near: 0.1, far: 40 }}
          gl={{
            antialias: true,
            alpha: false,
            powerPreference: "high-performance",
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.08,
          }}
        >
          <StudioScene {...props} isMobile={isMobile} />
        </Canvas>
      </div>
    </WebGLErrorBoundary>
  );
}
