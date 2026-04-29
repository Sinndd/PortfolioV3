"use client";

import { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

type Props = { lineCount?: number; reduced?: boolean };

function Lines({ lineCount = 220 }: { lineCount?: number }) {
  const ref = useRef<THREE.LineSegments>(null);
  const matRef = useRef<THREE.ShaderMaterial>(null);

  const { positions, attribs } = useMemo(() => {
    // Each line: from a random point on far ring to center
    const positions = new Float32Array(lineCount * 2 * 3);
    const attribs = new Float32Array(lineCount * 2);
    for (let i = 0; i < lineCount; i++) {
      const angle = (i / lineCount) * Math.PI * 2 + Math.random() * 0.6;
      const ring = 6 + Math.random() * 6;
      const z = -10 - Math.random() * 30;
      // start (far)
      positions[i * 6 + 0] = Math.cos(angle) * ring;
      positions[i * 6 + 1] = Math.sin(angle) * ring;
      positions[i * 6 + 2] = z;
      // end (closer to center)
      const len = 1.2 + Math.random() * 1.4;
      positions[i * 6 + 3] = Math.cos(angle) * (ring - 0.5);
      positions[i * 6 + 4] = Math.sin(angle) * (ring - 0.5);
      positions[i * 6 + 5] = z + len;

      attribs[i * 2 + 0] = i / lineCount;
      attribs[i * 2 + 1] = i / lineCount;
    }
    return { positions, attribs };
  }, [lineCount]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uColorNear: { value: new THREE.Color("#2563EB") },
      uColorFar: { value: new THREE.Color("#60A5FA") },
    }),
    []
  );

  useFrame((_, dt) => {
    if (matRef.current) matRef.current.uniforms.uTime.value += dt;
    if (!ref.current) return;
    const geom = ref.current.geometry as THREE.BufferGeometry;
    const pos = geom.attributes.position.array as Float32Array;
    for (let i = 0; i < lineCount; i++) {
      // advance each line forward (toward camera)
      pos[i * 6 + 2] += dt * 8;
      pos[i * 6 + 5] += dt * 8;
      if (pos[i * 6 + 2] > 5) {
        const angle = Math.random() * Math.PI * 2;
        const ring = 6 + Math.random() * 6;
        const z = -40 - Math.random() * 10;
        pos[i * 6 + 0] = Math.cos(angle) * ring;
        pos[i * 6 + 1] = Math.sin(angle) * ring;
        pos[i * 6 + 2] = z;
        const len = 1.2 + Math.random() * 1.4;
        pos[i * 6 + 3] = Math.cos(angle) * (ring - 0.5);
        pos[i * 6 + 4] = Math.sin(angle) * (ring - 0.5);
        pos[i * 6 + 5] = z + len;
      }
    }
    geom.attributes.position.needsUpdate = true;
  });

  return (
    <lineSegments ref={ref}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[positions, 3]}
          count={positions.length / 3}
        />
        <bufferAttribute
          attach="attributes-aSeed"
          args={[attribs, 1]}
          count={attribs.length}
        />
      </bufferGeometry>
      <shaderMaterial
        ref={matRef}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        vertexShader={`
          attribute float aSeed;
          varying float vSeed;
          varying float vDepth;
          void main() {
            vSeed = aSeed;
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            vDepth = -mv.z;
            gl_Position = projectionMatrix * mv;
          }
        `}
        fragmentShader={`
          uniform float uTime;
          uniform vec3 uColorNear;
          uniform vec3 uColorFar;
          varying float vSeed;
          varying float vDepth;
          void main() {
            float fade = smoothstep(40.0, 5.0, vDepth);
            vec3 color = mix(uColorNear, uColorFar, fade);
            gl_FragColor = vec4(color, fade * 0.9);
          }
        `}
      />
    </lineSegments>
  );
}

export default function WarpTunnel({ lineCount = 220, reduced }: Props) {
  return (
    <Canvas
      dpr={[1, reduced ? 1.25 : 1.5]}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      camera={{ position: [0, 0, 4], fov: 65 }}
      style={{ width: "100%", height: "100%" }}
    >
      <Lines lineCount={reduced ? Math.floor(lineCount / 2) : lineCount} />
    </Canvas>
  );
}
