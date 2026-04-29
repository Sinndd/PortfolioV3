"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

type Props = {
  /**
   * Real time elapsed since impact, in seconds. Pass -1 (or any
   * negative number) to indicate the impact has not happened yet.
   * Read each frame via ref so we don't re-render every tick.
   */
  tSinceImpactRef: React.MutableRefObject<number>;
};

const SMOKE_COUNT = 300;
const DEBRIS_COUNT = 80;
const SPARK_COUNT = 50;

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/**
 * Post-impact effect.
 *
 * Layered timeline (real seconds since impact, NOT scroll). Compressed
 * ~×0.6 vs the original to make the explosion feel snappier; smoke plume
 * particles keep their long ambient lifetime since the plume itself is
 * persistent.
 *
 *   0.00s → 0.30s  — Shockwave ring expands across the impact tangent plane
 *   0.10s → 0.40s  — Orange fireball grows to radius 4 (with pulsation)
 *   0.12s → 5.00s  — 80 instanced debris chunks fly, gravity, bounce, settle
 *   0.30s → 0.85s  — Yellow ball grows to radius 4.5, engulfs the orange
 *   0.30s+         — Smoke plume (300 particles, infinite loop)
 *   0.35s → 0.60s  — Orange fades out (yellow takes over)
 *   0.55s → 0.75s  — White-hot core flashes briefly at center
 *   0.70s          — Mushroom cap billows at top of column
 *   0.75s → 1.00s  — White core fades
 *   0.90s → 1.45s  — Yellow fades out
 *   1.10s          — Secondary cap forms above the first
 *   sparks: 50 particles, life 0.5–1.0s each, ballistic with gravity
 *
 * Caps and plume persist forever after their phase begins.
 */
export default function MushroomCloud({ tSinceImpactRef }: Props) {
  const groupRef = useRef<THREE.Group>(null);

  const fireballRef = useRef<THREE.Mesh>(null);
  const fireballMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const coreRef = useRef<THREE.Mesh>(null);
  const coreMatRef = useRef<THREE.MeshStandardMaterial>(null);

  const shockwaveRef = useRef<THREE.Mesh>(null);
  const shockwaveMatRef = useRef<THREE.MeshBasicMaterial>(null);

  const whiteCoreRef = useRef<THREE.Mesh>(null);
  const whiteCoreMatRef = useRef<THREE.MeshStandardMaterial>(null);

  const sparksRef = useRef<THREE.Points>(null);
  const sparksReplayRef = useRef(false);

  const cap1Ref = useRef<THREE.Mesh>(null);
  const cap2Ref = useRef<THREE.Mesh>(null);
  const capMatRef = useRef<THREE.MeshStandardMaterial>(null);

  const plumeRef = useRef<THREE.Points>(null);
  const plumeMatRef = useRef<THREE.ShaderMaterial>(null);

  const debrisRef = useRef<THREE.InstancedMesh>(null);
  const debrisDataRef = useRef<{
    position: THREE.Vector3;
    velocity: THREE.Vector3;
    rotation: THREE.Euler;
    angVel: THREE.Euler;
    bounced: number;
    scale: number;
  }[]>([]);

  // ───────── Smoke plume buffers ─────────
  const plume = useMemo(() => {
    const positions = new Float32Array(SMOKE_COUNT * 3);
    const velocities = new Float32Array(SMOKE_COUNT * 3);
    const ages = new Float32Array(SMOKE_COUNT); // 0..1
    const lifetimes = new Float32Array(SMOKE_COUNT);
    const seeds = new Float32Array(SMOKE_COUNT);
    for (let i = 0; i < SMOKE_COUNT; i++) {
      ages[i] = Math.random();
      lifetimes[i] = 4 + Math.random() * 4;
      seeds[i] = Math.random();
      velocities[i * 3 + 0] = (Math.random() - 0.5) * 0.4;
      velocities[i * 3 + 1] = 1.5 + Math.random() * 1.5;
      velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.4;
      positions[i * 3 + 0] = (Math.random() - 0.5) * 0.3;
      positions[i * 3 + 1] = Math.random() * 0.2;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 0.3;
    }
    return { positions, velocities, ages, lifetimes, seeds };
  }, []);

  // ───────── Spark buffers + per-particle data ─────────
  const sparks = useMemo(() => {
    const positions = new Float32Array(SPARK_COUNT * 3);
    const ages = new Float32Array(SPARK_COUNT); // 0..1, >=1 means dead
    // dynamic per-particle state lives outside the GPU buffer
    const data: Array<{
      velocity: THREE.Vector3;
      life: number;
      maxLife: number;
    }> = [];
    for (let i = 0; i < SPARK_COUNT; i++) {
      data.push({
        velocity: new THREE.Vector3(),
        life: 1.1, // start "dead" — first impact frame will reset
        maxLife: 1,
      });
      ages[i] = 1;
    }
    return { positions, ages, data };
  }, []);

  // Re-randomize spark velocities + reset positions/ages
  const resetSparks = useMemo(
    () => () => {
      for (let i = 0; i < SPARK_COUNT; i++) {
        const theta = Math.random() * Math.PI * 2;
        // Mostly upward hemisphere (cos(phi) ∈ [0.2, 1])
        const phi = Math.acos(0.2 + Math.random() * 0.8);
        const speed = 8 + Math.random() * 7;
        sparks.data[i].velocity.set(
          Math.sin(phi) * Math.cos(theta) * speed,
          Math.cos(phi) * speed,
          Math.sin(phi) * Math.sin(theta) * speed
        );
        sparks.data[i].life = 0;
        sparks.data[i].maxLife = 0.5 + Math.random() * 0.5;
        sparks.positions[i * 3 + 0] = 0;
        sparks.positions[i * 3 + 1] = 0;
        sparks.positions[i * 3 + 2] = 0;
        sparks.ages[i] = 0;
      }
    },
    [sparks]
  );

  // ───────── Debris seed data ─────────
  useEffect(() => {
    const arr: typeof debrisDataRef.current = [];
    for (let i = 0; i < DEBRIS_COUNT; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(0.4 + Math.random() * 0.6);
      const speed = 4 + Math.random() * 8;
      const dir = new THREE.Vector3(
        Math.sin(phi) * Math.cos(theta),
        Math.cos(phi),
        Math.sin(phi) * Math.sin(theta)
      );
      arr.push({
        position: new THREE.Vector3(0, 0, 0),
        velocity: dir.multiplyScalar(speed),
        rotation: new THREE.Euler(
          Math.random() * Math.PI,
          Math.random() * Math.PI,
          Math.random() * Math.PI
        ),
        angVel: new THREE.Euler(
          (Math.random() - 0.5) * 8,
          (Math.random() - 0.5) * 8,
          (Math.random() - 0.5) * 8
        ),
        bounced: 0,
        scale: 0.05 + Math.random() * 0.1,
      });
    }
    debrisDataRef.current = arr;
  }, []);

  const plumeUniforms = useMemo(
    () => ({ uPixelScale: { value: 1 } }),
    []
  );

  // ───────── Per-frame scratch objects ─────────
  const tmpMatrix = useMemo(() => new THREE.Matrix4(), []);
  const tmpQuat = useMemo(() => new THREE.Quaternion(), []);
  const tmpScale = useMemo(() => new THREE.Vector3(), []);
  const tmpEuler = useMemo(() => new THREE.Euler(), []);
  const tmpVec = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, dt) => {
    const t = tSinceImpactRef.current;
    const group = groupRef.current;
    if (!group) return;

    // Position + orientation come from the parent anchor (a child of
    // Mars's rotating group). We just toggle visibility here.
    const visible = t >= 0;
    group.visible = visible;
    if (!visible) {
      // While not impacted, mark sparks as un-replayed so the next impact
      // re-randomizes them.
      sparksReplayRef.current = false;
      return;
    }

    // ── Shockwave — flat ring expanding across the impact tangent plane ──
    if (shockwaveRef.current) {
      const k = clamp01(t / 0.3); // expand 0 → 0.3s
      const radius = easeOut(k) * 8;
      shockwaveRef.current.scale.setScalar(Math.max(0.001, radius));
      shockwaveRef.current.visible = t < 0.4;
      if (shockwaveMatRef.current) {
        shockwaveMatRef.current.opacity = 1 - k;
        shockwaveMatRef.current.transparent = true;
        shockwaveMatRef.current.needsUpdate = true;
      }
    }

    // ── Orange fireball — initial blast (faster fade so the yellow takes over) ──
    if (fireballRef.current) {
      const k = clamp01((t - 0.1) / 0.3);     // grow 0.1 → 0.4s, peak radius 4
      const fade = clamp01((t - 0.35) / 0.25); // fade 0.35 → 0.6s
      const radius = easeOut(k) * 4;
      const pulse = 1 + Math.sin(t * 18) * 0.05;
      fireballRef.current.scale.setScalar(Math.max(0.001, radius * pulse));
      fireballRef.current.visible = t > 0.08 && fade < 0.99;
      if (fireballMatRef.current) {
        fireballMatRef.current.opacity = 1 - fade;
        fireballMatRef.current.emissiveIntensity = 3 * (1 - fade);
        fireballMatRef.current.transparent = true;
        fireballMatRef.current.needsUpdate = true;
      }
    }

    // ── Yellow ball — delayed second wave, same shape as orange, slightly bigger ──
    if (coreRef.current) {
      const k = clamp01((t - 0.3) / 0.55);    // grow 0.3 → 0.85s
      const fade = clamp01((t - 0.9) / 0.55); // fade 0.9 → 1.45s
      const radius = easeOut(k) * 4.5;
      const pulse = 1 + Math.sin(t * 21 + 0.7) * 0.045;
      coreRef.current.scale.setScalar(Math.max(0.001, radius * pulse));
      coreRef.current.visible = t > 0.28 && fade < 0.99;
      if (coreMatRef.current) {
        coreMatRef.current.opacity = 1 - fade;
        coreMatRef.current.emissiveIntensity = 3 * (1 - fade);
        coreMatRef.current.transparent = true;
        coreMatRef.current.needsUpdate = true;
      }
    }

    // ── White-hot core — small bright flash at the heart of the yellow phase ──
    if (whiteCoreRef.current) {
      const k = clamp01((t - 0.55) / 0.2);   // grow 0.55 → 0.75s
      const fade = clamp01((t - 0.75) / 0.25); // fade 0.75 → 1.0s
      const radius = easeOut(k) * 1.6;
      const pulse = 1 + Math.sin(t * 32) * 0.07;
      whiteCoreRef.current.scale.setScalar(
        Math.max(0.001, radius * pulse)
      );
      whiteCoreRef.current.visible = t > 0.53 && fade < 0.99;
      if (whiteCoreMatRef.current) {
        whiteCoreMatRef.current.opacity = 1 - fade;
        whiteCoreMatRef.current.emissiveIntensity = 7 * (1 - fade);
        whiteCoreMatRef.current.transparent = true;
        whiteCoreMatRef.current.needsUpdate = true;
      }
    }

    // ── Sparks / embers burst (one-shot, ~50 particles, ballistic) ──
    if (sparksRef.current) {
      // First frame after impact: re-seed all particles
      if (!sparksReplayRef.current) {
        resetSparks();
        sparksReplayRef.current = true;
      }

      const geom = sparksRef.current.geometry as THREE.BufferGeometry;
      const pos = geom.attributes.position.array as Float32Array;
      const ageAttr = geom.attributes.aAge.array as Float32Array;
      const gravity = 14;
      const localDt = Math.min(dt, 1 / 30);

      let anyAlive = false;
      for (let i = 0; i < SPARK_COUNT; i++) {
        const d = sparks.data[i];
        if (d.life < d.maxLife) {
          anyAlive = true;
          d.life += localDt;
          d.velocity.y -= gravity * localDt;
          pos[i * 3 + 0] += d.velocity.x * localDt;
          pos[i * 3 + 1] += d.velocity.y * localDt;
          pos[i * 3 + 2] += d.velocity.z * localDt;
          ageAttr[i] = Math.min(1, d.life / d.maxLife);
        } else {
          ageAttr[i] = 1; // dead — fragment shader will discard via alpha
        }
      }
      geom.attributes.position.needsUpdate = true;
      geom.attributes.aAge.needsUpdate = true;
      sparksRef.current.visible = anyAlive;
    }

    // ── Mushroom cap (0.7s → ∞) ──
    if (cap1Ref.current) {
      const k = clamp01((t - 0.7) / 1.0);
      const billow = easeOut(k);
      const extra = Math.max(0, t - 1.7) * 0.06;
      const sx = 1.5 + billow * 2.5 + extra;
      const sz = sx;
      const sy = 1.2 + billow * 0.6;
      cap1Ref.current.visible = t > 0.68;
      cap1Ref.current.scale.set(sx, sy, sz);
      const stemHeight =
        8 * easeOut(clamp01((t - 0.5) / 0.7)) + Math.max(0, t - 1.2) * 0.35;
      cap1Ref.current.position.set(0, Math.max(1.0, stemHeight + 0.6), 0);
      cap1Ref.current.rotation.y += dt * 0.18;
    }
    if (cap2Ref.current) {
      const k = clamp01((t - 1.1) / 1.0);
      const billow = easeOut(k);
      const extra = Math.max(0, t - 2.1) * 0.04;
      const sx = 0.9 + billow * 1.6 + extra;
      const sz = sx;
      const sy = 1.0 + billow * 0.4;
      cap2Ref.current.visible = t > 1.08;
      cap2Ref.current.scale.set(sx, sy, sz);
      const stemHeight =
        8 * easeOut(clamp01((t - 0.5) / 0.7)) + Math.max(0, t - 1.2) * 0.35;
      cap2Ref.current.position.set(0, Math.max(2.0, stemHeight + 2.6), 0);
      cap2Ref.current.rotation.y -= dt * 0.12;
    }

    // ── Smoke plume (kicks in at 0.3s, then loops forever) ──
    if (plumeRef.current && t > 0.3) {
      const geom = plumeRef.current.geometry as THREE.BufferGeometry;
      const pos = geom.attributes.position.array as Float32Array;
      const ageAttr = geom.attributes.aAge.array as Float32Array;
      const wind = 0.002;

      for (let i = 0; i < SMOKE_COUNT; i++) {
        plume.ages[i] += dt / plume.lifetimes[i];

        if (plume.ages[i] > 1) {
          plume.ages[i] = 0;
          plume.lifetimes[i] = 4 + Math.random() * 4;
          plume.velocities[i * 3 + 0] = (Math.random() - 0.5) * 0.4;
          plume.velocities[i * 3 + 1] = 1.5 + Math.random() * 1.5;
          plume.velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.4;
          pos[i * 3 + 0] = (Math.random() - 0.5) * 0.3;
          pos[i * 3 + 1] = Math.random() * 0.2;
          pos[i * 3 + 2] = (Math.random() - 0.5) * 0.3;
        } else {
          pos[i * 3 + 0] += plume.velocities[i * 3 + 0] * dt + wind;
          pos[i * 3 + 1] += plume.velocities[i * 3 + 1] * dt;
          pos[i * 3 + 2] += plume.velocities[i * 3 + 2] * dt;
          const swirl =
            Math.sin(plume.ages[i] * 4 + plume.seeds[i] * 6) * 0.04;
          pos[i * 3 + 0] += swirl * dt;
        }
        ageAttr[i] = plume.ages[i];
      }

      geom.attributes.position.needsUpdate = true;
      geom.attributes.aAge.needsUpdate = true;
      plumeRef.current.visible = true;
    } else if (plumeRef.current) {
      plumeRef.current.visible = false;
    }

    // ── Debris (0.2s → 5s active, then settled) ──
    if (debrisRef.current && debrisDataRef.current.length === DEBRIS_COUNT) {
      const data = debrisDataRef.current;
      const gravity = 14;
      const groundY = 0;
      const startsAt = 0.12;
      const settleAt = 5;

      const active = t >= startsAt && t < settleAt;
      debrisRef.current.visible = t > startsAt;

      if (active) {
        const localDt = Math.min(dt, 1 / 30);
        for (let i = 0; i < DEBRIS_COUNT; i++) {
          const d = data[i];

          if (t - dt < startsAt) {
            d.position.set(0, 0, 0);
            d.bounced = 0;
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.acos(0.4 + Math.random() * 0.6);
            const speed = 4 + Math.random() * 8;
            d.velocity.set(
              Math.sin(phi) * Math.cos(theta) * speed,
              Math.cos(phi) * speed,
              Math.sin(phi) * Math.sin(theta) * speed
            );
          }

          d.velocity.y -= gravity * localDt;
          d.position.x += d.velocity.x * localDt;
          d.position.y += d.velocity.y * localDt;
          d.position.z += d.velocity.z * localDt;

          if (d.position.y < groundY && d.bounced < 3) {
            d.position.y = groundY;
            d.velocity.y = -d.velocity.y * 0.3;
            d.velocity.x *= 0.7;
            d.velocity.z *= 0.7;
            d.bounced += 1;
          }

          d.rotation.x += d.angVel.x * localDt;
          d.rotation.y += d.angVel.y * localDt;
          d.rotation.z += d.angVel.z * localDt;
          tmpEuler.copy(d.rotation);
          tmpQuat.setFromEuler(tmpEuler);
          tmpVec.copy(d.position);
          tmpScale.setScalar(d.scale);
          tmpMatrix.compose(tmpVec, tmpQuat, tmpScale);
          debrisRef.current.setMatrixAt(i, tmpMatrix);
        }
        debrisRef.current.instanceMatrix.needsUpdate = true;
      }
    }
  });

  return (
    <group ref={groupRef} visible={false}>
      {/* Shockwave ring — flat on the impact tangent plane (cloud-local XZ).
          Default RingGeometry sits in XY; rotate -90° around X to lay it flat. */}
      <mesh
        ref={shockwaveRef}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.02, 0]}
        visible={false}
      >
        <ringGeometry args={[0.95, 1.0, 96]} />
        <meshBasicMaterial
          ref={shockwaveMatRef}
          color="#cce5ff"
          transparent
          opacity={1}
          side={THREE.DoubleSide}
          depthWrite={false}
          toneMapped={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* Fireball */}
      <mesh ref={fireballRef} visible={false}>
        <sphereGeometry args={[1, 24, 18]} />
        <meshStandardMaterial
          ref={fireballMatRef}
          color="#FF4500"
          emissive="#FF2200"
          emissiveIntensity={3}
          roughness={0.9}
          metalness={0}
          toneMapped={false}
          transparent
          opacity={1}
        />
      </mesh>

      {/* Yellow second-wave ball — same sphere geometry + material profile
          as the orange fireball (same segments, roughness, emissive scheme),
          just a different colour and slightly larger max radius (4.5 vs 4). */}
      <mesh ref={coreRef} visible={false}>
        <sphereGeometry args={[1, 24, 18]} />
        <meshStandardMaterial
          ref={coreMatRef}
          color="#FFE844"
          emissive="#FFCC22"
          emissiveIntensity={3}
          roughness={0.9}
          metalness={0}
          toneMapped={false}
          transparent
          opacity={1}
        />
      </mesh>

      {/* White-hot core — small bright sphere flashing at the heart of the
          yellow phase. Uses high emissiveIntensity so the bloom passes
          turn it into a piercing white burst even though the mesh is small. */}
      <mesh ref={whiteCoreRef} visible={false}>
        <sphereGeometry args={[1, 24, 18]} />
        <meshStandardMaterial
          ref={whiteCoreMatRef}
          color="#ffffff"
          emissive="#ffffff"
          emissiveIntensity={7}
          roughness={1}
          metalness={0}
          toneMapped={false}
          transparent
          opacity={1}
        />
      </mesh>

      {/* Sparks / embers — 50 ballistic point sprites with gravity, age-tinted */}
      <points ref={sparksRef} visible={false}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[sparks.positions, 3]}
            count={sparks.positions.length / 3}
          />
          <bufferAttribute
            attach="attributes-aAge"
            args={[sparks.ages, 1]}
            count={sparks.ages.length}
          />
        </bufferGeometry>
        <shaderMaterial
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          vertexShader={`
            attribute float aAge;
            varying float vAge;
            void main() {
              vAge = aAge;
              vec4 mv = modelViewMatrix * vec4(position, 1.0);
              float size = 8.0 - aAge * 5.5;
              gl_PointSize = size * (300.0 / max(0.5, -mv.z));
              gl_Position = projectionMatrix * mv;
            }
          `}
          fragmentShader={`
            varying float vAge;
            void main() {
              if (vAge >= 1.0) discard;
              vec2 uv = gl_PointCoord - 0.5;
              float d = length(uv);
              if (d > 0.5) discard;
              float soft = smoothstep(0.5, 0.0, d);

              vec3 white  = vec3(1.0, 1.0, 1.0);
              vec3 yellow = vec3(1.0, 0.9, 0.3);
              vec3 orange = vec3(1.0, 0.4, 0.05);

              vec3 col = mix(white, yellow, smoothstep(0.0, 0.4, vAge));
              col = mix(col, orange, smoothstep(0.4, 0.85, vAge));

              float alpha = soft * (1.0 - smoothstep(0.85, 1.0, vAge));
              gl_FragColor = vec4(col, alpha);
            }
          `}
        />
      </points>

      {/* Primary cap — flattened sphere */}
      <mesh ref={cap1Ref} scale={[1, 0.6, 1]} visible={false}>
        <sphereGeometry args={[1, 32, 24]} />
        <meshStandardMaterial
          ref={capMatRef}
          color="#5b4632"
          roughness={1}
          metalness={0}
          transparent
          opacity={0.85}
        />
      </mesh>

      {/* Secondary smaller cap above */}
      <mesh ref={cap2Ref} scale={[1, 0.6, 1]} visible={false}>
        <sphereGeometry args={[1, 24, 18]} />
        <meshStandardMaterial
          color="#6a5240"
          roughness={1}
          metalness={0}
          transparent
          opacity={0.7}
        />
      </mesh>

      {/* Infinite smoke plume */}
      <points ref={plumeRef} visible={false}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[plume.positions, 3]}
            count={plume.positions.length / 3}
          />
          <bufferAttribute
            attach="attributes-aAge"
            args={[plume.ages, 1]}
            count={plume.ages.length}
          />
        </bufferGeometry>
        <shaderMaterial
          ref={plumeMatRef}
          uniforms={plumeUniforms}
          transparent
          depthWrite={false}
          blending={THREE.NormalBlending}
          vertexShader={`
            attribute float aAge;
            varying float vAge;
            void main() {
              vAge = aAge;
              vec4 mv = modelViewMatrix * vec4(position, 1.0);
              float size = 18.0 + aAge * 80.0;
              gl_PointSize = size * (300.0 / max(0.5, -mv.z));
              gl_Position = projectionMatrix * mv;
            }
          `}
          fragmentShader={`
            varying float vAge;
            void main() {
              vec2 uv = gl_PointCoord - 0.5;
              float d = length(uv);
              if (d > 0.5) discard;
              float soft = smoothstep(0.5, 0.05, d);

              vec3 hot  = vec3(1.0, 0.27, 0.0);   // #FF4500
              vec3 mid  = vec3(0.53, 0.53, 0.53); // #888888
              vec3 col  = mix(hot, mid, smoothstep(0.0, 0.45, vAge));

              float alpha = soft * (0.85 - smoothstep(0.55, 1.0, vAge) * 0.85);
              gl_FragColor = vec4(col, alpha);
            }
          `}
        />
      </points>

      {/* Instanced debris chunks — UFO hull pieces scattering */}
      <instancedMesh
        ref={debrisRef}
        args={[undefined, undefined, DEBRIS_COUNT]}
        visible={false}
        castShadow
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial
          color="#3a3a3a"
          metalness={0.7}
          roughness={0.45}
        />
      </instancedMesh>
    </group>
  );
}
