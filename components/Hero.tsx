"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { motion } from "framer-motion";
import gsap from "gsap";
import AnimatedText from "./AnimatedText";
import RippleButton from "./RippleButton";

const HeroScene = dynamic(() => import("./three/HeroScene"), {
  ssr: false,
  loading: () => null,
});

export default function Hero() {
  const sectionRef = useRef<HTMLElement>(null);
  const titleRef = useRef<HTMLDivElement>(null);
  const scrollCueRef = useRef<HTMLDivElement>(null);

  const progressRef = useRef(0);

  const [reduced, setReduced] = useState(false);
  const [supportsWebGL, setSupportsWebGL] = useState(true);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches);

    const mq = window.matchMedia("(max-width: 767px)");
    setIsMobile(mq.matches);
    const onMq = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    mq.addEventListener("change", onMq);

    try {
      const c = document.createElement("canvas");
      const gl =
        (c.getContext("webgl2") as WebGL2RenderingContext | null) ||
        (c.getContext("webgl") as WebGLRenderingContext | null);
      if (!gl) {
        setSupportsWebGL(false);
        return;
      }
      const dm = (navigator as Navigator & { deviceMemory?: number })
        .deviceMemory;
      if (typeof dm === "number" && dm < 4) setReduced(true);
    } catch {
      setSupportsWebGL(false);
    }

    return () => mq.removeEventListener("change", onMq);
  }, []);

  useEffect(() => {
    if (!sectionRef.current || reduced || !supportsWebGL || isMobile) return;

    // Auto-play timeline (no scroll-pin, no scrub).
    //   t=0    → page mount, UFO is far away, progress 0
    //   t=3.0  → progress = 0.75 (impact frame inside HeroScene)
    //   t=4.0  → progress = 1.0 (timeline progress complete; explosion still
    //            playing out in real-time inside MushroomCloud)
    //   t=4.6  → hero title starts fading in, after the explosion peak has
    //            passed (white core fades 0.75→1.0s post-impact = ~3.75–4.0s
    //            since mount, so the title appears once the flash is done).
    const ctx = gsap.context(() => {
      const tl = gsap.timeline();

      // 1) Drive 3D progress from 0 → 1 over 4 s
      tl.to(
        progressRef,
        { current: 1, duration: 4, ease: "none" },
        0
      );

      // 2) Hide the scroll cue early — it's irrelevant during auto-play
      tl.to(
        scrollCueRef.current,
        { autoAlpha: 0, y: -8, ease: "power2.out", duration: 0.5 },
        0.4
      );

      // 3) Title fades in after the explosion peak
      gsap.set(titleRef.current, { autoAlpha: 0, y: 24 });
      tl.to(
        titleRef.current,
        { autoAlpha: 1, y: 0, ease: "power3.out", duration: 0.9 },
        4.6
      );
    }, sectionRef);

    return () => ctx.revert();
  }, [reduced, supportsWebGL, isMobile]);

  const showScene = supportsWebGL && !reduced && !isMobile;

  return (
    <section
      id="top"
      ref={sectionRef}
      className="relative h-[100svh] w-full overflow-hidden bg-ink-900"
    >
      <div className="relative h-[100svh] w-full">
        <div className="absolute inset-0 z-0">
          {showScene ? (
            <HeroScene progressRef={progressRef} reduced={reduced} />
          ) : (
            <StaticHeroFallback />
          )}
        </div>

        {/* Top status bar */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 0.6 }}
          className="absolute inset-x-0 top-0 z-10 mx-auto mt-32 flex w-full max-w-7xl items-center justify-between px-4 text-[11px] font-medium uppercase tracking-[0.22em] text-ink-100/80 sm:px-8"
        >
          <div className="flex items-center gap-2">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-70" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-accent" />
            </span>
            <span>Available — Q3 2026</span>
          </div>
          <div className="hidden gap-6 sm:flex">
            <span>Paris · 48.8° N</span>
            <span>Folio v.05</span>
          </div>
        </motion.div>

        {/* Scroll cue */}
        <div
          ref={scrollCueRef}
          className="absolute bottom-10 left-1/2 z-10 hidden -translate-x-1/2 flex-col items-center gap-2 text-[10px] uppercase tracking-[0.3em] text-ink-100/80 sm:flex"
        >
          <span>Scroll to explore</span>
          <motion.span
            animate={{ y: [0, 6, 0] }}
            transition={{
              repeat: Infinity,
              duration: 1.6,
              ease: "easeInOut",
            }}
            className="h-8 w-px bg-gradient-to-b from-accent-soft to-transparent"
          />
        </div>

        {/* Hero title — revealed at end of cinematic */}
        <div
          ref={titleRef}
          className="absolute inset-0 z-10 flex items-center justify-center px-4 sm:px-8"
        >
          <div className="mx-auto w-full max-w-7xl">
            <p className="mb-8 ml-1 flex items-center gap-3 font-mono text-xs uppercase tracking-[0.3em] text-ink-100/80 sm:text-sm">
              <span className="h-px w-10 bg-accent-soft/60" />
              Full-stack developer
            </p>

            <h1 className="font-display font-extrabold leading-[0.86] tracking-tightest text-ink-50 text-glow">
              <span className="block text-[clamp(3.5rem,12vw,11rem)]">
                <AnimatedText text="Nathan" stagger={0.04} delay={0.05} />
              </span>
              <span className="block text-[clamp(3.5rem,12vw,11rem)]">
                <AnimatedText text="Delestre" stagger={0.04} delay={0.18} />
                <span className="text-accent">.</span>
              </span>
            </h1>

            <div className="mt-12 flex flex-col items-start justify-between gap-8 sm:flex-row sm:items-end">
              <p className="max-w-md text-base leading-relaxed text-ink-100/85 sm:text-lg">
                I build fast, considered products end-to-end —
                <span className="text-ink-50"> React + TypeScript</span> on the
                surface,
                <span className="text-ink-50"> Node and Postgres</span>{" "}
                underneath.
              </p>

              <div className="flex items-center gap-3">
                <RippleButton href="#work" variant="primary">
                  <span>Selected work</span>
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 14 14"
                    className="transition-transform group-hover:translate-x-0.5"
                  >
                    <path
                      d="M3 7h8M7 3l4 4-4 4"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      fill="none"
                    />
                  </svg>
                </RippleButton>
                <RippleButton href="#contact" variant="ghost">
                  Get in touch
                </RippleButton>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function StaticHeroFallback() {
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-ink-900">
      <div
        className="absolute inset-0 bg-grid-faint opacity-30"
        style={{ backgroundSize: "80px 80px" }}
      />
      <div
        className="absolute left-1/2 top-1/2 h-[60vmax] w-[60vmax] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-20 blur-3xl"
        style={{
          background: "radial-gradient(circle, rgb(var(--accent)) 0%, transparent 60%)",
        }}
      />
    </div>
  );
}
