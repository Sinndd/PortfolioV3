"use client";

import { forwardRef, useImperativeHandle, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

export type UFOHandle = {
  group: THREE.Group;
  ringMaterial: THREE.MeshStandardMaterial;
  beam: THREE.Mesh;
  enginePoint: THREE.PointLight;
};

type Props = {
  /** 0..1 hero progress. Controls engine pulse + beam fade in phase 2. */
  progressRef: React.MutableRefObject<number>;
  /** Rim accent color (theme-aware) */
  accentHex: string;
};

/**
 * Stylized flying saucer assembled from primitives. The geometry never
 * deforms — the saucer remains fully recognizable from approach to the
 * exact frame of impact. Per spec:
 *   - body: SphereGeometry scaled Y to 0.25
 *   - dome: hemisphere on top
 *   - ring: TorusGeometry, always glowing #2563EB at intensity 2.0
 *   - material: dark metallic, metalness 0.9 / roughness 0.2
 *   - dome carries a permanent specular highlight
 *
 * Sparks (random PointLights around the ring) flash during phase 2 to sell
 * the "losing control" beat without ever altering the underlying geometry.
 */
const UFO = forwardRef<UFOHandle, Props>(function UFO({ progressRef }, ref) {
  const groupRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const beamRef = useRef<THREE.Mesh>(null);
  const engineLightRef = useRef<THREE.PointLight>(null);
  const sparkRefs = useRef<Array<THREE.PointLight | null>>([]);

  const ringMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#2563EB",
        emissive: "#2563EB",
        emissiveIntensity: 2.0,
        metalness: 0.7,
        roughness: 0.25,
        toneMapped: false, // bloom passes pick this up cleanly
      }),
    []
  );

  const domeMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: "#0b1226",
        transmission: 0.55,
        opacity: 0.9,
        transparent: true,
        roughness: 0.05,
        metalness: 0.2,
        clearcoat: 1,
        clearcoatRoughness: 0.04,
        ior: 1.5,
      }),
    []
  );

  useImperativeHandle(ref, () => ({
    group: groupRef.current!,
    ringMaterial: ringMat,
    beam: beamRef.current!,
    enginePoint: engineLightRef.current!,
  }));

  useFrame(() => {
    const t = performance.now() * 0.001;
    const p = progressRef.current;

    // Engine pulse — never goes to zero so the saucer always reads "powered"
    if (engineLightRef.current) {
      const pulse = 0.85 + Math.sin(t * 4) * 0.15;
      const dying = 1 - Math.max(0, (p - 0.55) / 0.2);
      engineLightRef.current.intensity = 4.5 * pulse * Math.max(0.25, dying);
    }

    // Beam: ramps down + flickers in phase 2 (the only thing that fades)
    if (beamRef.current) {
      const mat = beamRef.current.material as THREE.MeshBasicMaterial;
      const alive = 1 - THREE.MathUtils.smoothstep(p, 0.4, 0.7);
      const flicker = Math.random() < 0.1 ? 0.4 : 1.0;
      mat.opacity = 0.5 * alive * flicker;
      mat.needsUpdate = true;
    }

    // Spark lights around the ring — separate from ring material so the
    // ring itself never dims. Probability ramps up across phase 2.
    sparkRefs.current.forEach((s) => {
      if (!s) return;
      const losing = THREE.MathUtils.smoothstep(p, 0.45, 0.74);
      const baseChance = 0.05 + losing * 0.25;
      if (Math.random() < baseChance) {
        s.intensity = 3 + Math.random() * 5;
        const angle = Math.random() * Math.PI * 2;
        s.position.set(Math.cos(angle) * 0.95, 0.02, Math.sin(angle) * 0.95);
      } else {
        s.intensity *= 0.85;
      }
    });
  });

  return (
    <group ref={groupRef}>
      {/* Body — wide flat disc */}
      <mesh scale={[1, 0.25, 1]}>
        <sphereGeometry args={[1, 64, 32]} />
        <meshStandardMaterial
          color="#cfd1d8"
          metalness={0.9}
          roughness={0.2}
        />
      </mesh>

      {/* Underside (slightly darker, narrower) */}
      <mesh position={[0, -0.04, 0]} scale={[0.85, 0.16, 0.85]}>
        <sphereGeometry args={[1, 32, 24]} />
        <meshStandardMaterial color="#7d808a" metalness={0.85} roughness={0.35} />
      </mesh>

      {/* Equator emissive ring — always glowing */}
      <mesh ref={ringRef} rotation={[Math.PI / 2, 0, 0]} material={ringMat}>
        <torusGeometry args={[1.02, 0.05, 16, 96]} />
      </mesh>

      {/* Glass dome — hemisphere centered on top of disc */}
      <mesh
        position={[0, 0.06, 0]}
        material={domeMat}
        scale={[0.55, 0.55, 0.55]}
      >
        <sphereGeometry args={[1, 32, 24, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </mesh>

      {/* Permanent specular highlight on dome (small bright spot) */}
      <mesh position={[0.13, 0.34, 0.16]} scale={0.045}>
        <sphereGeometry args={[1, 16, 16]} />
        <meshBasicMaterial color="#ffffff" toneMapped={false} />
      </mesh>

      {/* Anti-gravity beam (cone) */}
      <mesh ref={beamRef} position={[0, -1.4, 0]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[0.7, 2.6, 32, 1, true]} />
        <meshBasicMaterial
          color="#2563EB"
          transparent
          opacity={0.5}
          side={THREE.DoubleSide}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </mesh>

      {/* Engine glow underneath — pulsing blue/white */}
      <pointLight
        ref={engineLightRef}
        position={[0, -0.25, 0]}
        color="#60A5FA"
        intensity={4.5}
        distance={6}
      />

      {/* Stationary cool rim light to keep the disc readable from the side */}
      <pointLight
        position={[2, 0.2, 0]}
        color="#3B82F6"
        intensity={0.6}
        distance={4}
      />

      {/* Random spark lights around the ring (phase 2) */}
      {Array.from({ length: 5 }).map((_, i) => (
        <pointLight
          key={i}
          ref={(el) => {
            sparkRefs.current[i] = el;
          }}
          color="#ffffff"
          intensity={0}
          distance={3}
        />
      ))}
    </group>
  );
});

export default UFO;
