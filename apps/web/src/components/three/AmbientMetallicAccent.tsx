"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";

function AmbientSilkMesh() {
  const meshRef = useRef<THREE.Mesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const pointer = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = -(e.clientY / window.innerHeight) * 2 + 1;
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => window.removeEventListener("mousemove", onMove);
  }, []);

  const curveGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-4.2, -0.7, -0.4),
      new THREE.Vector3(-1.5, 0.6, 0.2),
      new THREE.Vector3(1.4, -0.5, 0.3),
      new THREE.Vector3(4.2, 0.7, -0.3),
    ]);
    return new THREE.TubeGeometry(curve, 64, 0.08, 16, false);
  }, []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    if (meshRef.current) {
      meshRef.current.rotation.z = Math.sin(t * 0.4) * 0.08;
      meshRef.current.position.x = THREE.MathUtils.lerp(
        meshRef.current.position.x,
        pointer.current.x * 0.3,
        dt * 3
      );
      meshRef.current.position.y = THREE.MathUtils.lerp(
        meshRef.current.position.y,
        pointer.current.y * 0.2,
        dt * 3
      );
    }
    if (ringRef.current) {
      ringRef.current.rotation.y = t * 0.25;
      ringRef.current.rotation.x = Math.cos(t * 0.3) * 0.2;
    }
  });

  return (
    <>
      <ambientLight intensity={1.1} />
      <directionalLight position={[4, 4, 4]} intensity={1.5} color="#FFF8E8" />
      <Environment resolution={128} frames={1}>
        <Lightformer intensity={2.4} color="#FFFFFF" position={[0, 4, 2]} scale={[10, 4, 1]} />
        <Lightformer intensity={2.2} color="#FF99C8" position={[-4, 0, 2]} scale={[6, 4, 1]} />
        <Lightformer intensity={2.2} color="#FFE6A3" position={[4, 0, 2]} scale={[6, 4, 1]} />
      </Environment>

      <mesh ref={meshRef} geometry={curveGeo}>
        <meshPhysicalMaterial
          color="#FF85B8"
          metalness={0.85}
          roughness={0.16}
          clearcoat={1}
          iridescence={0.65}
        />
      </mesh>

      <mesh ref={ringRef} position={[2.2, 0.1, -1.2]}>
        <torusGeometry args={[1.15, 0.028, 16, 80]} />
        <meshPhysicalMaterial color="#F3D697" metalness={0.95} roughness={0.14} clearcoat={1} />
      </mesh>
    </>
  );
}

export function AmbientMetallicAccent({ className = "" }: { className?: string }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduced) setMounted(true);
  }, []);

  if (!mounted) return null;

  return (
    <div
      aria-hidden
      className={`pointer-events-none absolute inset-x-0 top-0 h-[420px] overflow-hidden opacity-70 ${className}`}
    >
      <Canvas
        dpr={[1, 1.4]}
        camera={{ position: [0, 0, 5], fov: 40 }}
        gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
      >
        <AmbientSilkMesh />
      </Canvas>
    </div>
  );
}
