"use client";

import React, { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";

interface SilkHairRibbonsProps {
  progressRef: React.MutableRefObject<number>;
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
  isMobile?: boolean;
}

const vertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uWaveAmplitude;
  uniform float uSmoothness;
  uniform vec2 uPointer;
  varying vec2 vUv;
  varying float vElevation;

  void main() {
    vUv = uv;
    vec3 pos = position;

    // Flowing hair-silk wave that straightens smoothly as uSmoothness -> 1.0 (Keratin chapter!)
    float waveFreq = mix(2.6, 0.85, uSmoothness);
    float wave1 = sin(pos.x * waveFreq + uTime * 1.45 + pos.y * 0.9) * 0.28 * uWaveAmplitude;
    float wave2 = cos(pos.x * (waveFreq * 1.5) - uTime * 1.1) * 0.14 * uWaveAmplitude;

    // Subtle pointer magnetic silk deflection
    float distToPointer = distance(uv, uPointer * 0.5 + 0.5);
    float pointerWave = exp(-distToPointer * 3.2) * 0.22 * sin(uTime * 2.5);

    float elev = (wave1 + wave2) * (1.0 - uSmoothness * 0.85) + pointerWave;
    pos.z += elev;
    pos.y += elev * 0.35;

    vElevation = elev;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform float uTime;
  uniform float uSmoothness;
  uniform float uColorShift;
  varying vec2 vUv;
  varying float vElevation;

  void main() {
    // Tri-metallic studio palette: White Metallic, Bright Pink Metallic, Gold Metallic
    vec3 whiteMetal = vec3(0.985, 0.988, 0.996);
    vec3 brightPinkMetal = vec3(1.0, 0.51, 0.72);
    vec3 pearlPink = vec3(1.0, 0.78, 0.88);
    vec3 goldMetal = vec3(0.95, 0.80, 0.44);

    float grad = clamp(vUv.x + vElevation * 0.35, 0.0, 1.0);
    vec3 baseColor = mix(whiteMetal, pearlPink, smoothstep(0.0, 0.48, grad));
    baseColor = mix(baseColor, brightPinkMetal, smoothstep(0.35, 0.78, grad));
    baseColor = mix(baseColor, goldMetal, smoothstep(0.68, 1.0, grad));

    // Chapter 4 (Hair Coloring): iridescent prism sweep across metallic rose/pink/gold
    float iridescence = 0.5 + 0.5 * sin(vUv.x * 12.0 - uTime * 2.2 + vUv.y * 4.0);
    vec3 prismColor = mix(brightPinkMetal, goldMetal, iridescence);
    prismColor = mix(prismColor, whiteMetal, smoothstep(0.75, 1.0, iridescence));
    vec3 color = mix(baseColor, prismColor, uColorShift * 0.72);

    // Chapter 3 (Keratin Smoothing): sweeping liquid-mirror specular sheen band
    float sheenCenter = fract(uTime * 0.28 + vUv.y * 0.15);
    float sheenBand = smoothstep(0.14, 0.0, abs(vUv.x - sheenCenter));
    color += vec3(1.0, 0.97, 0.90) * sheenBand * (0.28 + uSmoothness * 0.52);

    // Soft longitudinal strand highlight
    float strandGlow = pow(1.0 - abs(vUv.y - 0.5) * 2.0, 1.6);
    color = mix(color, whiteMetal, strandGlow * 0.25);

    // Soft feathered edges
    float edgeAlpha = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x)
                    * smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.78, vUv.y);

    gl_FragColor = vec4(color, edgeAlpha * (0.68 + uSmoothness * 0.22));
  }
`;

export function SilkHairRibbons({ progressRef, pointerRef, isMobile = false }: SilkHairRibbonsProps) {
  const groupRef = useRef<THREE.Group>(null);
  const materialsRef = useRef<THREE.ShaderMaterial[]>([]);

  const ribbons = useMemo(() => {
    const count = isMobile ? 6 : 10;
    return Array.from({ length: count }).map((_, i) => {
      const t = i / (count - 1) - 0.5;
      return {
        y: t * 2.8,
        z: -1.4 - Math.abs(t) * 1.1,
        rotZ: t * 0.18,
        rotX: 0.14 + t * 0.08,
        width: 9.5 + (i % 3) * 1.4,
        height: 0.32 + (i % 2) * 0.14,
      };
    });
  }, [isMobile]);

  const shaderMaterials = useMemo(() => {
    const mats = ribbons.map(
      () =>
        new THREE.ShaderMaterial({
          vertexShader,
          fragmentShader,
          transparent: true,
          depthWrite: false,
          side: THREE.DoubleSide,
          uniforms: {
            uTime: { value: 0 },
            uWaveAmplitude: { value: 0.85 },
            uSmoothness: { value: 0.0 },
            uColorShift: { value: 0.0 },
            uPointer: { value: new THREE.Vector2(0, 0) },
          },
        })
    );
    materialsRef.current = mats;
    return mats;
  }, [ribbons]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const p = progressRef.current;
    const t = state.clock.elapsedTime;

    // Compute chapter-driven shader targets:
    // Ch2 (0.18-0.38): airy waves | Ch3 (0.38-0.58): straighten smoothness -> 1 | Ch4 (0.58-0.78): prismatic color shift -> 1
    const keratinBlend = THREE.MathUtils.smoothstep(p, 0.35, 0.52) * (1 - THREE.MathUtils.smoothstep(p, 0.58, 0.72));
    const colorBlend = THREE.MathUtils.smoothstep(p, 0.56, 0.72) * (1 - THREE.MathUtils.smoothstep(p, 0.8, 0.95));
    const waveAmp = THREE.MathUtils.lerp(1.05, 0.12, keratinBlend);

    for (let i = 0; i < materialsRef.current.length; i++) {
      const mat = materialsRef.current[i];
      mat.uniforms.uTime.value = t + i * 0.45;
      mat.uniforms.uWaveAmplitude.value = THREE.MathUtils.lerp(mat.uniforms.uWaveAmplitude.value, waveAmp, dt * 4);
      mat.uniforms.uSmoothness.value = THREE.MathUtils.lerp(mat.uniforms.uSmoothness.value, keratinBlend, dt * 4);
      mat.uniforms.uColorShift.value = THREE.MathUtils.lerp(mat.uniforms.uColorShift.value, colorBlend, dt * 4);
      mat.uniforms.uPointer.value.lerp(new THREE.Vector2(pointerRef.current.x, pointerRef.current.y), dt * 5);
    }

    if (groupRef.current) {
      groupRef.current.rotation.y = THREE.MathUtils.lerp(
        groupRef.current.rotation.y,
        pointerRef.current.x * 0.14 + Math.sin(p * Math.PI * 2) * 0.18,
        dt * 3
      );
    }
  });

  return (
    <group ref={groupRef}>
      {ribbons.map((r, i) => (
        <mesh
          key={i}
          position={[0, r.y, r.z]}
          rotation={[r.rotX, 0, r.rotZ]}
          material={shaderMaterials[i]}
        >
          <planeGeometry args={[r.width, r.height, isMobile ? 40 : 72, 6]} />
        </mesh>
      ))}
    </group>
  );
}
