"use client";

import { useMemo, useRef, useEffect } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

type Props = { count?: number; reduced?: boolean };

function Field({ count = 2000, reduced }: Props) {
  const ref = useRef<THREE.Points>(null);
  const mouseRef = useRef({ x: 0, y: 0 });
  const targetRef = useRef({ x: 0, y: 0 });

  const { positions, depths } = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const depths = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 26;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 18;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 14;
      depths[i] = Math.random();
    }
    return { positions, depths };
  }, [count]);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      targetRef.current.x = (e.clientX / window.innerWidth - 0.5) * 2;
      targetRef.current.y = -(e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener("mousemove", onMove);
    return () => window.removeEventListener("mousemove", onMove);
  }, []);

  useFrame((state, dt) => {
    if (!ref.current) return;

    mouseRef.current.x += (targetRef.current.x - mouseRef.current.x) * 0.04;
    mouseRef.current.y += (targetRef.current.y - mouseRef.current.y) * 0.04;
    ref.current.position.x = mouseRef.current.x * 0.6;
    ref.current.position.y = mouseRef.current.y * 0.4;

    const t = state.clock.elapsedTime;
    ref.current.rotation.z = Math.sin(t * 0.05) * 0.02;
    ref.current.rotation.y += dt * 0.005;

    const geom = ref.current.geometry as THREE.BufferGeometry;
    const pos = geom.attributes.position.array as Float32Array;
    for (let i = 0; i < count; i++) {
      const d = depths[i];
      pos[i * 3 + 1] += dt * 0.02 * (0.5 + d);
      if (pos[i * 3 + 1] > 9) pos[i * 3 + 1] = -9;
    }
    geom.attributes.position.needsUpdate = true;
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[positions, 3]}
          count={positions.length / 3}
        />
      </bufferGeometry>
      <pointsMaterial
        size={reduced ? 0.025 : 0.035}
        color="#60A5FA"
        transparent
        opacity={0.55}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

export default function BackgroundField({ count, reduced }: Props) {
  return (
    <Canvas
      dpr={[1, reduced ? 1.25 : 1.5]}
      gl={{ antialias: false, alpha: true, powerPreference: "high-performance" }}
      camera={{ position: [0, 0, 10], fov: 60 }}
      style={{ width: "100%", height: "100%" }}
    >
      <Field count={count} reduced={reduced} />
    </Canvas>
  );
}
