"use client";

import { forwardRef, useImperativeHandle, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

export type MarsHandle = {
  group: THREE.Group;
};

type Props = {
  /** Mars radius in world units */
  radius?: number;
  /** Whether the soft halo glow is visible (theme-dependent) */
  haloOpacity?: number;
  /**
   * Anything passed as children renders inside Mars's rotating group, so it
   * inherits Mars's spin (e.g. crash debris parented to the planet).
   */
  children?: React.ReactNode;
};

/**
 * Procedural Mars: noise-based color + bump on a sphere, plus thin
 * atmosphere shell rendered with an additive shader.
 */
const Mars = forwardRef<MarsHandle, Props>(function Mars(
  { radius = 4.5, haloOpacity = 0.55, children },
  ref
) {
  const groupRef = useRef<THREE.Group>(null);
  const surfaceRef = useRef<THREE.Mesh>(null);

  // Procedural noise textures (color + bump)
  const { colorMap, bumpMap } = useMemo(() => {
    const size = 512;
    const c = document.createElement("canvas");
    c.width = c.height = size;
    const ctx = c.getContext("2d")!;

    // Base gradient
    const grd = ctx.createLinearGradient(0, 0, 0, size);
    grd.addColorStop(0, "#cf5b27");
    grd.addColorStop(0.5, "#a93b1c");
    grd.addColorStop(1, "#702612");
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, size, size);

    // Sprinkle dots / craters / streaks
    for (let i = 0; i < 800; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const r = 1 + Math.random() * 4;
      const a = 0.04 + Math.random() * 0.18;
      ctx.fillStyle = `rgba(255, 220, 180, ${a})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 200; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const r = 4 + Math.random() * 14;
      const a = 0.18 + Math.random() * 0.25;
      ctx.fillStyle = `rgba(50, 18, 8, ${a})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    const colorMap = new THREE.CanvasTexture(c);
    colorMap.wrapS = colorMap.wrapT = THREE.RepeatWrapping;

    // Bump map: greyscale variant
    const bc = document.createElement("canvas");
    bc.width = bc.height = size;
    const bctx = bc.getContext("2d")!;
    bctx.fillStyle = "#7a7a7a";
    bctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 600; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const r = 2 + Math.random() * 12;
      const v = 60 + Math.random() * 120;
      bctx.fillStyle = `rgba(${v}, ${v}, ${v}, 0.6)`;
      bctx.beginPath();
      bctx.arc(x, y, r, 0, Math.PI * 2);
      bctx.fill();
    }
    const bumpMap = new THREE.CanvasTexture(bc);
    bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;

    return { colorMap, bumpMap };
  }, []);

  // Atmosphere shader uniforms
  const atmoUniforms = useMemo(
    () => ({
      uHaloOpacity: { value: haloOpacity },
      uColor: { value: new THREE.Color("#ff7a3d") },
    }),
    [haloOpacity]
  );

  useFrame((_, dt) => {
    if (groupRef.current) groupRef.current.rotation.y += dt * 0.04;
    atmoUniforms.uHaloOpacity.value = haloOpacity;
  });

  useImperativeHandle(ref, () => ({
    group: groupRef.current!,
  }));

  return (
    <group ref={groupRef}>
      <mesh ref={surfaceRef} castShadow receiveShadow>
        <sphereGeometry args={[radius, 96, 64]} />
        <meshStandardMaterial
          map={colorMap}
          bumpMap={bumpMap}
          bumpScale={0.06}
          roughness={0.95}
          metalness={0.0}
        />
      </mesh>

      {/* Atmosphere — slightly larger sphere, additive shader */}
      <mesh scale={1.06}>
        <sphereGeometry args={[radius, 64, 48]} />
        <shaderMaterial
          uniforms={atmoUniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          side={THREE.BackSide}
          vertexShader={`
            varying vec3 vNormal;
            varying vec3 vWorld;
            void main() {
              vNormal = normalize(normalMatrix * normal);
              vec4 wp = modelMatrix * vec4(position, 1.0);
              vWorld = wp.xyz;
              gl_Position = projectionMatrix * viewMatrix * wp;
            }
          `}
          fragmentShader={`
            uniform float uHaloOpacity;
            uniform vec3 uColor;
            varying vec3 vNormal;
            varying vec3 vWorld;
            void main() {
              vec3 view = normalize(cameraPosition - vWorld);
              float fresnel = pow(1.0 - max(dot(view, vNormal), 0.0), 2.4);
              gl_FragColor = vec4(uColor, fresnel * uHaloOpacity);
            }
          `}
        />
      </mesh>

      {/* Anything attached to Mars (e.g. crash debris) lives inside the
          rotating group, so it inherits the planet's Y-axis spin. */}
      {children}
    </group>
  );
});

export default Mars;
