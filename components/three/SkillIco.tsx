"use client";

import { useRef, useMemo } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

type Props = { detail?: 0 | 1 | 2; hovering: boolean; size?: number };

function Ico({ detail = 1, hovering, size = 1 }: Props) {
  const meshRef = useRef<THREE.Mesh>(null);
  const wireRef = useRef<THREE.LineSegments>(null);

  const { icoGeom, edges } = useMemo(() => {
    const icoGeom = new THREE.IcosahedronGeometry(size, detail);
    const edges = new THREE.EdgesGeometry(icoGeom);
    return { icoGeom, edges };
  }, [detail, size]);

  const target = useRef(0);

  useFrame((state, dt) => {
    target.current +=
      ((hovering ? 1 : 0) - target.current) * Math.min(1, dt * 6);
    const t = target.current;
    if (meshRef.current) {
      meshRef.current.rotation.y += dt * (0.4 + t * 0.8);
      meshRef.current.rotation.x += dt * 0.18;
      const s =
        1 + t * 0.18 + Math.sin(state.clock.elapsedTime * 2) * 0.02 * t;
      meshRef.current.scale.setScalar(s);
    }
    if (wireRef.current && meshRef.current) {
      wireRef.current.rotation.copy(meshRef.current.rotation);
      wireRef.current.scale.copy(meshRef.current.scale);
    }
  });

  return (
    <>
      <mesh ref={meshRef} geometry={icoGeom}>
        <meshStandardMaterial
          color="#0A0A0A"
          metalness={0.6}
          roughness={0.3}
          emissive="#1E40AF"
          emissiveIntensity={hovering ? 0.8 : 0.25}
          transparent
          opacity={0.85}
        />
      </mesh>
      <lineSegments ref={wireRef} geometry={edges}>
        <lineBasicMaterial
          color={hovering ? "#60A5FA" : "#2563EB"}
          transparent
          opacity={0.95}
        />
      </lineSegments>
    </>
  );
}

export default function SkillIco({ detail = 1, hovering, size = 1 }: Props) {
  return (
    <Canvas
      dpr={[1, 1.75]}
      gl={{ antialias: true, alpha: true }}
      camera={{ position: [0, 0, 3.4], fov: 45 }}
      style={{ width: "100%", height: "100%" }}
    >
      <ambientLight intensity={0.4} />
      <pointLight position={[3, 3, 3]} intensity={2.2} color="#60A5FA" />
      <pointLight position={[-3, -2, 2]} intensity={1.2} color="#2563EB" />
      <Ico detail={detail} hovering={hovering} size={size} />
    </Canvas>
  );
}
