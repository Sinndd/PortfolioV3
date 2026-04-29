"use client";

import { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

type Props = {
  hovering: boolean;
  seed?: number;
  /** Cursor position in 0..1 UV space (origin top-left). Updated from parent. */
  mouseRef?: React.MutableRefObject<{ x: number; y: number }>;
};

function Plane({ hovering, seed = 0, mouseRef }: Props) {
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const targetHover = useRef(0);
  const smoothMouse = useRef(new THREE.Vector2(0.5, 0.5));

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uHover: { value: 0 },
      uSeed: { value: seed },
      uMouse: { value: new THREE.Vector2(0.5, 0.5) },
      uColorA: { value: new THREE.Color("#0A0A0A") },
      uColorB: { value: new THREE.Color("#2563EB") },
      uColorC: { value: new THREE.Color("#60A5FA") },
    }),
    [seed]
  );

  useFrame((_, dt) => {
    if (!matRef.current) return;
    matRef.current.uniforms.uTime.value += dt;

    targetHover.current +=
      ((hovering ? 1 : 0) - targetHover.current) * Math.min(1, dt * 6);
    matRef.current.uniforms.uHover.value = targetHover.current;

    if (mouseRef?.current) {
      // Convert from screen-space UV (origin top-left) to plane UV (origin bottom-left)
      const target = new THREE.Vector2(
        mouseRef.current.x,
        1 - mouseRef.current.y
      );
      smoothMouse.current.lerp(target, Math.min(1, dt * 8));
      matRef.current.uniforms.uMouse.value.copy(smoothMouse.current);
    }
  });

  return (
    <mesh>
      <planeGeometry args={[6, 4, 96, 96]} />
      <shaderMaterial
        ref={matRef}
        uniforms={uniforms}
        vertexShader={`
          uniform float uTime;
          uniform float uHover;
          uniform float uSeed;
          uniform vec2 uMouse;
          varying vec2 vUv;
          varying float vDistort;
          varying float vRipple;

          float hash(vec2 p) {
            return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
          }
          float noise(vec2 p) {
            vec2 i = floor(p);
            vec2 f = fract(p);
            f = f * f * (3.0 - 2.0 * f);
            float a = hash(i);
            float b = hash(i + vec2(1.0, 0.0));
            float c = hash(i + vec2(0.0, 1.0));
            float d = hash(i + vec2(1.0, 1.0));
            return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
          }

          void main() {
            vUv = uv;
            vec3 p = position;
            float n = noise(uv * 4.0 + uTime * 0.4 + uSeed);
            float dist = (n - 0.5) * (0.15 + uHover * 0.6);

            // Cursor-driven ripple: a traveling ring centered on uMouse
            float md = distance(uv, uMouse);
            float ripple =
              sin(md * 28.0 - uTime * 6.0) *
              smoothstep(0.55, 0.0, md) *
              uHover * 0.25;

            p.z += dist + ripple;
            vDistort = dist;
            vRipple = ripple;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
          }
        `}
        fragmentShader={`
          uniform float uTime;
          uniform float uHover;
          uniform vec2 uMouse;
          uniform vec3 uColorA;
          uniform vec3 uColorB;
          uniform vec3 uColorC;
          varying vec2 vUv;
          varying float vDistort;
          varying float vRipple;

          float rand(vec2 co){
            return fract(sin(dot(co, vec2(12.9898, 78.233))) * 43758.5453);
          }

          void main() {
            vec2 uv = vUv;

            float scan = sin(uv.y * 220.0 + uTime * 4.0) * 0.06;

            float split = uHover * 0.025;
            float jitter = (rand(vec2(floor(uv.y * 60.0), floor(uTime * 10.0))) - 0.5) * uHover * 0.04;

            float r = smoothstep(0.0, 1.0, uv.x + split + jitter);
            float g = smoothstep(0.0, 1.0, uv.x + jitter);
            float b = smoothstep(0.0, 1.0, uv.x - split + jitter);

            vec3 base = mix(uColorA, uColorB, vUv.x + vDistort * 2.0);
            base = mix(base, uColorC, smoothstep(0.4, 1.0, uv.y + vDistort) * 0.6);

            // Cursor highlight glow
            float md = distance(uv, uMouse);
            float glow = smoothstep(0.4, 0.0, md) * uHover;
            base += uColorC * glow * 0.45;
            base += abs(vRipple) * 4.0 * uColorC;

            vec3 color = vec3(
              base.r + r * 0.05 + uHover * 0.18,
              base.g + g * 0.05 + uHover * 0.10,
              base.b + b * 0.05 + uHover * 0.30
            );

            color += scan * (0.4 + uHover * 0.6);
            float d = distance(uv, vec2(0.5));
            color *= 1.0 - smoothstep(0.5, 0.95, d) * 0.7;

            gl_FragColor = vec4(color, 1.0);
          }
        `}
      />
    </mesh>
  );
}

export default function ProjectShader({ hovering, seed, mouseRef }: Props) {
  return (
    <Canvas
      dpr={[1, 1.5]}
      gl={{ antialias: true, alpha: true }}
      camera={{ position: [0, 0, 4.2], fov: 45 }}
      style={{ width: "100%", height: "100%" }}
    >
      <Plane hovering={hovering} seed={seed} mouseRef={mouseRef} />
    </Canvas>
  );
}
