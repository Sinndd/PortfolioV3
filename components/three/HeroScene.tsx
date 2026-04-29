"use client";

import { useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  EffectComposer,
  Bloom,
  Vignette,
  ChromaticAberration,
  Noise,
} from "@react-three/postprocessing";
import { BlendFunction } from "postprocessing";
import * as THREE from "three";

import UFO, { UFOHandle } from "./UFO";
import Mars, { MarsHandle } from "./Mars";
import Starfield from "./Starfield";
import MushroomCloud from "./MushroomCloud";

type Props = {
  /** scroll progress 0..1 driven externally (GSAP ScrollTrigger scrub) */
  progressRef: React.MutableRefObject<number>;
  reduced?: boolean;
};

const MARS_CENTER = new THREE.Vector3(2.5, -2.0, -2);
const MARS_RADIUS = 4.5;

/** scroll progress at which the UFO actually impacts Mars. */
const IMPACT_T = 0.75;

function smoothstep(edge0: number, edge1: number, x: number) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}
function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function PositionedMars({
  marsRef,
  haloOpacity,
  children,
}: {
  marsRef: React.RefObject<MarsHandle | null>;
  haloOpacity: number;
  children?: React.ReactNode;
}) {
  return (
    <group position={MARS_CENTER}>
      <Mars ref={marsRef} radius={MARS_RADIUS} haloOpacity={haloOpacity}>
        {children}
      </Mars>
    </group>
  );
}

function Scene({ progressRef, reduced }: Props) {
  const ufoRef = useRef<UFOHandle>(null);
  const marsRef = useRef<MarsHandle>(null);
  const flashLightRef = useRef<THREE.PointLight>(null);
  /**
   * Empty group rendered as a child of Mars's rotating group. On impact we
   * position + orient it (in Mars-local space) and the MushroomCloud lives
   * inside it — so smoke, stem, cap and crater all rotate with the planet.
   */
  const cloudAnchorRef = useRef<THREE.Group>(null);

  const { camera } = useThree();

  // Real time tracking for the explosion timeline
  const impactClockRef = useRef<number | null>(null); // clock.elapsedTime when impact crossed
  const tSinceImpactRef = useRef<number>(-1);

  // World-space impact location (used by the brief flash light)
  const impactPosRef = useMemo(() => new THREE.Vector3(), []);
  // Latch so we only position the cloud anchor once per impact cycle
  const cloudPlacedRef = useRef(false);

  const path = useMemo(() => {
    const start = new THREE.Vector3(-12, 5, 6);
    const surfaceDir = new THREE.Vector3(-0.3, 0.85, 0.45).normalize();
    const impact = surfaceDir
      .clone()
      .multiplyScalar(MARS_RADIUS)
      .add(MARS_CENTER);
    impactPosRef.copy(impact);

    // Last 3 control points are colinear along the surface normal — this
    // forces CatmullRom's tangent at the endpoint to match `surfaceDir`,
    // so the UFO descends perpendicular to the surface and lands exactly
    // at `impact` (no skim, no overshoot, no rebound).
    const diveStart = impact.clone().addScaledVector(surfaceDir, 4.0);
    const diveMid = impact.clone().addScaledVector(surfaceDir, 1.5);

    return new THREE.CatmullRomCurve3(
      [
        start,
        new THREE.Vector3(-7, 4, 4),
        new THREE.Vector3(-2.5, 3.0, 2.5),
        diveStart,
        diveMid,
        impact,
      ],
      false,
      "catmullrom",
      0.5
    );
  }, [impactPosRef]);

  const sceneBg = "#050608";
  const fogNear = 14;
  const fogFar = 60;
  const aberrationOffset = useMemo(
    () => new THREE.Vector2(0.0006, 0.0006),
    []
  );

  const baseCamPos = useMemo(() => new THREE.Vector3(0, 0, 12), []);
  const target = useMemo(() => new THREE.Vector3(), []);

  useFrame((state) => {
    const p = progressRef.current;
    const t = state.clock.elapsedTime;

    const phase1 = smoothstep(0, 0.4, p);
    const phase2 = smoothstep(0.4, IMPACT_T, p);

    // ───── Camera FOV + position ─────
    const fov = lerp(75, 55, smoothstep(0.4, IMPACT_T, p));
    if ((camera as THREE.PerspectiveCamera).fov !== fov) {
      (camera as THREE.PerspectiveCamera).fov = fov;
      camera.updateProjectionMatrix();
    }

    baseCamPos.set(
      lerp(0, 1.0, phase1),
      lerp(0.4, 0.0, phase2),
      lerp(12, 8.5, phase2)
    );
    camera.position.copy(baseCamPos);

    // ───── Impact-time tracking (real seconds since impact) ─────
    if (p >= IMPACT_T && impactClockRef.current === null) {
      impactClockRef.current = t;
      cloudPlacedRef.current = false;
    } else if (p < IMPACT_T - 0.05) {
      // Reset on scroll-back so the explosion can replay cleanly
      impactClockRef.current = null;
      cloudPlacedRef.current = false;
    }
    const tSI =
      impactClockRef.current !== null ? t - impactClockRef.current : -1;
    tSinceImpactRef.current = tSI;

    // ───── Camera shake: 8 sharp pulses ~80ms apart ─────
    if (tSI >= 0 && tSI < 0.7) {
      const pulse = Math.sin(tSI * Math.PI * 12.5); // ~8 pulses across 0.64s
      const decay = Math.exp(-tSI * 4.5);
      const amp = Math.abs(pulse) * decay * 0.35;
      camera.position.x += (Math.random() - 0.5) * amp * 1.4;
      camera.position.y += (Math.random() - 0.5) * amp * 1.4;
      camera.position.z += (Math.random() - 0.5) * amp * 0.8;
    }

    target.set(MARS_CENTER.x * 0.3, MARS_CENTER.y * 0.4 + 0.4, 0);
    camera.lookAt(target);

    // ───── UFO trajectory (intact until exact impact frame) ─────
    if (ufoRef.current?.group) {
      const u = Math.min(p / IMPACT_T, 1);
      const point = path.getPoint(u);
      ufoRef.current.group.position.copy(point);

      // Wobble + losing-control tilt — geometry never deforms
      ufoRef.current.group.rotation.x =
        Math.sin(t * 1.2) * 0.05 + phase2 * 0.35;
      ufoRef.current.group.rotation.z =
        Math.cos(t * 0.9) * 0.06 + phase2 * 0.55;
      ufoRef.current.group.rotation.y += 0.012;

      // Scale ramps in approach, locks at full size for close approach
      const s = lerp(0.55, 0.85, phase1);
      ufoRef.current.group.scale.setScalar(s);

      // Hide at the EXACT impact frame
      ufoRef.current.group.visible = p < IMPACT_T;
    }

    // ───── Flash light: instant spike at impact, decays fast ─────
    if (flashLightRef.current) {
      flashLightRef.current.position.copy(impactPosRef);
      if (tSI >= 0 && tSI < 0.4) {
        // Step 1: intensity 50, decay over 200ms primary then trail
        flashLightRef.current.intensity = 50 * Math.exp(-tSI * 14);
      } else {
        flashLightRef.current.intensity = 0;
      }
    }

    // Bloom intensity stays constant (set on the <Bloom> element below).
    // The impact "spike" is produced by the high-intensity flashLightRef
    // above — its luminance exceeds the bloom luminanceThreshold and the
    // post-process picks it up automatically. Driving Bloom.intensity via a
    // ref breaks under R3FP × React 19: ref ends up in the rest-spread that
    // R3FP serializes via JSON.stringify(a) for memo, and once the ref's
    // .current is the BloomEffect (an Object3D with parent ↔ children),
    // JSON.stringify hits the cycle and crashes the whole canvas.

    // ───── Cloud anchor (positioned once, on impact) ─────
    if (
      tSI >= 0.05 &&
      !cloudPlacedRef.current &&
      marsRef.current &&
      cloudAnchorRef.current
    ) {
      // Position the cloud anchor in Mars-local space so it rotates with
      // the planet. Compute local impact = Mars-inverse-transform · world
      // impact. Then orient the anchor so its local +Y points along the
      // local surface normal (which is just localImpact normalized, since
      // Mars is a sphere centered at its group origin).
      const marsGroup = marsRef.current.group;
      const local = impactPosRef.clone();
      marsGroup.worldToLocal(local);
      cloudAnchorRef.current.position.copy(local);
      const localUp = local.clone().normalize();
      cloudAnchorRef.current.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        localUp
      );

      cloudPlacedRef.current = true;
    }
  });

  return (
    <>
      <color attach="background" args={[sceneBg]} />
      <fog attach="fog" args={[sceneBg, fogNear, fogFar]} />

      <ambientLight intensity={0.12} />
      {/* Sun: top-right directional */}
      <directionalLight
        position={[8, 7, 5]}
        intensity={1.4}
        color="#fff5e6"
      />
      {/* Blue rim light on UFO */}
      <pointLight
        position={[-5, 2, 4]}
        color="#60A5FA"
        intensity={1.6}
        distance={20}
      />
      {/* Impact white flash */}
      <pointLight
        ref={flashLightRef}
        color="#ffffff"
        intensity={0}
        distance={28}
      />

      <Starfield count={reduced ? 600 : 1500} radius={70} />

      <PositionedMars marsRef={marsRef} haloOpacity={0.55}>
        {/* Cloud anchor lives inside Mars's rotating group → smoke,
            stem, cap, debris all rotate with the planet. Positioned and
            oriented imperatively when the impact frame fires. */}
        <group ref={cloudAnchorRef}>
          <MushroomCloud tSinceImpactRef={tSinceImpactRef} />
        </group>
      </PositionedMars>

      <UFO ref={ufoRef} progressRef={progressRef} accentHex="#2563EB" />

      <EffectComposer multisampling={0}>
        <Bloom
          intensity={1.6}
          luminanceThreshold={0.2}
          luminanceSmoothing={0.6}
          mipmapBlur
          radius={0.85}
        />
        <ChromaticAberration
          offset={aberrationOffset}
          radialModulation={false}
          modulationOffset={0}
          blendFunction={BlendFunction.NORMAL}
        />
        <Noise opacity={0.04} blendFunction={BlendFunction.OVERLAY} />
        <Vignette eskil={false} offset={0.2} darkness={0.85} />
      </EffectComposer>
    </>
  );
}

export default function HeroScene({ progressRef, reduced }: Props) {
  return (
    <Canvas
      dpr={[1, reduced ? 1.25 : 1.75]}
      gl={{
        antialias: true,
        alpha: false,
        powerPreference: "high-performance",
      }}
      camera={{ position: [0, 0, 12], fov: 75, near: 0.1, far: 200 }}
      style={{ width: "100%", height: "100%" }}
    >
      <Scene progressRef={progressRef} reduced={reduced} />
    </Canvas>
  );
}
