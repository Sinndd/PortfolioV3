"use client";

import { motion } from "framer-motion";
import dynamic from "next/dynamic";
import { useRef, useState, MouseEvent } from "react";
import { cn } from "@/lib/utils";
import LazyMount from "./LazyMount";

const ProjectShader = dynamic(() => import("./three/ProjectShader"), {
  ssr: false,
  loading: () => null,
});

function ShaderFallback() {
  return (
    <div
      aria-hidden
      className="absolute inset-0"
      style={{
        background:
          "linear-gradient(135deg, rgb(var(--ink-800)) 0%, rgb(var(--accent-deep)) 65%, rgb(var(--accent-soft)) 100%)",
      }}
    />
  );
}

export type Project = {
  index: string;
  title: string;
  year: string;
  category: string;
  blurb: string;
  href: string;
  tags: string[];
};

const MAX_TILT = 12; // degrees
const LIFT = 18; // px translateZ on hover

export default function ProjectCard({
  project,
  delay = 0,
  seed = 0,
}: {
  project: Project;
  delay?: number;
  seed?: number;
}) {
  const ref = useRef<HTMLAnchorElement>(null);
  const [hovering, setHovering] = useState(false);
  // Cursor position in 0..1 space, shared with the WebGL shader
  const mouseRef = useRef({ x: 0.5, y: 0.5 });

  const onMove = (e: MouseEvent<HTMLAnchorElement>) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width; // 0..1
    const py = (e.clientY - r.top) / r.height; // 0..1

    mouseRef.current.x = px;
    mouseRef.current.y = py;

    const nx = (px - 0.5) * 2;
    const ny = (py - 0.5) * 2;
    const ry = nx * MAX_TILT;
    const rx = -ny * MAX_TILT;

    el.style.transform = `perspective(1000px) translateZ(${LIFT}px) rotateX(${rx}deg) rotateY(${ry}deg)`;
    el.style.setProperty("--shine-x", `${px * 100}%`);
    el.style.setProperty("--shine-y", `${py * 100}%`);
  };

  const onLeave = () => {
    const el = ref.current;
    if (!el) return;
    el.style.transform =
      "perspective(1000px) translateZ(0) rotateX(0) rotateY(0)";
    setHovering(false);
  };
  const onEnter = () => setHovering(true);

  return (
    <motion.a
      ref={ref}
      href={project.href}
      data-cursor="view"
      onMouseMove={onMove}
      onMouseEnter={onEnter}
      onMouseLeave={onLeave}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        "group relative block overflow-hidden rounded-2xl border border-ink-100/10 bg-ink-800",
        "transition-[box-shadow,border-color] duration-500 hover:border-accent/40 card-elev",
        hovering &&
          "shadow-[0_30px_80px_-20px_rgb(var(--accent)/0.35),0_0_60px_-10px_rgb(var(--accent)/0.25)]"
      )}
      style={{
        transformStyle: "preserve-3d",
        willChange: "transform",
        transition:
          "transform 240ms cubic-bezier(0.22,1,0.36,1), box-shadow 400ms ease, border-color 400ms ease",
      }}
    >
      <div
        className="relative aspect-[5/4] sm:aspect-[16/11]"
        data-cursor-canvas="true"
      >
        <LazyMount
          className="absolute inset-0"
          fallback={<ShaderFallback />}
        >
          <ProjectShader hovering={hovering} seed={seed} mouseRef={mouseRef} />
        </LazyMount>

        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink-900/85 via-ink-900/30 to-ink-900/30"
        />

        {/* Shine */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
          style={{
            background:
              "radial-gradient(circle at var(--shine-x, 50%) var(--shine-y, 50%), rgb(var(--ink-50) / 0.18), transparent 35%)",
            mixBlendMode: "screen",
          }}
        />

        {/* Decorative composition: huge index number */}
        <div className="absolute inset-0 flex items-end overflow-hidden">
          <span
            aria-hidden
            className="select-none font-display text-[16rem] font-extrabold leading-[0.8] tracking-tightest text-ink-50/[0.06] sm:text-[22rem]"
            style={{ transform: "translate(-2%, 14%)" }}
          >
            {project.index}
          </span>
        </div>

        {/* Top meta */}
        <div className="absolute inset-x-0 top-0 flex items-center justify-between p-6">
          <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-ink-100">
            {project.index} / {project.category}
          </span>
          <span className="font-mono text-[10px] tracking-[0.22em] text-ink-100">
            {project.year}
          </span>
        </div>

        {/* Bottom title block */}
        <div className="absolute inset-x-0 bottom-0 p-6">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h3 className="font-display text-2xl font-bold leading-[0.95] tracking-tight text-ink-50 sm:text-3xl">
                {project.title}
              </h3>
              <p className="mt-2 max-w-md text-sm text-ink-100/85">
                {project.blurb}
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {project.tags.map((t, i) => (
                  <span
                    key={t}
                    className="inline-block rounded-full border border-ink-100/25 bg-ink-900/40 px-2 py-0.5 text-[10px] uppercase tracking-[0.14em] text-ink-100 backdrop-blur-sm"
                    style={{
                      transform: hovering
                        ? "translateY(0) scale(1)"
                        : "translateY(4px) scale(0.96)",
                      opacity: hovering ? 1 : 0.7,
                      transition: `transform 360ms cubic-bezier(0.22,1,0.36,1) ${i * 50}ms, opacity 360ms ease ${i * 50}ms`,
                    }}
                  >
                    {t}
                  </span>
                ))}
              </div>
            </div>

            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-ink-100/30 bg-ink-900/40 text-ink-50 backdrop-blur-sm transition-all duration-500 group-hover:rotate-45 group-hover:border-accent group-hover:text-accent">
              <svg width="13" height="13" viewBox="0 0 13 13">
                <path
                  d="M3 10L10 3M10 3H5M10 3V8"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                />
              </svg>
            </span>
          </div>
        </div>
      </div>
    </motion.a>
  );
}
