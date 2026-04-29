"use client";

import { motion } from "framer-motion";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import ScrambleText from "./ScrambleText";
import CountUp from "./CountUp";
import SectionWipe from "./SectionWipe";
import LazyMount from "./LazyMount";

const SkillIco = dynamic(() => import("./three/SkillIco"), {
  ssr: false,
  loading: () => (
    <div className="grid h-full w-full place-items-center">
      <div className="h-12 w-12 animate-pulse rounded-full bg-accent/20" />
    </div>
  ),
});

function SkillIcoFallback() {
  return (
    <div className="grid h-full w-full place-items-center">
      <div
        className="h-20 w-20 rounded-full opacity-50 blur-md"
        style={{
          background:
            "radial-gradient(circle, rgb(var(--accent)) 0%, transparent 70%)",
        }}
      />
    </div>
  );
}

type SkillItem = {
  name: string;
  level: number; // 0..100
  desc: string;
  /** Hover animation flavor */
  flavor: "bounce" | "spin" | "shake";
};

type Category = {
  name: string;
  detail: 0 | 1 | 2;
  skills: SkillItem[];
};

const categories: Category[] = [
  {
    name: "Frontend",
    detail: 1,
    skills: [
      { name: "TypeScript", level: 95, desc: "Daily driver since 2018", flavor: "bounce" },
      { name: "React", level: 92, desc: "Hooks, suspense, RSCs", flavor: "spin" },
      { name: "Next.js", level: 88, desc: "App router, server actions", flavor: "shake" },
      { name: "Tailwind", level: 90, desc: "Design-systems via tokens", flavor: "bounce" },
      { name: "Three.js / R3F", level: 75, desc: "Shaders, postprocessing", flavor: "spin" },
    ],
  },
  {
    name: "Backend",
    detail: 0,
    skills: [
      { name: "Node.js", level: 90, desc: "APIs, queues, workers", flavor: "shake" },
      { name: "Postgres", level: 88, desc: "Indexing, planner reading", flavor: "bounce" },
      { name: "Redis", level: 80, desc: "Caching, streams, pub/sub", flavor: "spin" },
      { name: "tRPC", level: 82, desc: "Typed RPC end-to-end", flavor: "shake" },
      { name: "GraphQL", level: 70, desc: "Federation, dataloaders", flavor: "bounce" },
    ],
  },
  {
    name: "Systems",
    detail: 2,
    skills: [
      { name: "Rust", level: 65, desc: "WASM, perf-critical work", flavor: "spin" },
      { name: "Docker", level: 85, desc: "Composes & multi-stage", flavor: "shake" },
      { name: "AWS", level: 78, desc: "ECS, RDS, Lambda, S3", flavor: "bounce" },
      { name: "Vercel", level: 92, desc: "Edge, ISR, image opt", flavor: "spin" },
      { name: "Prisma", level: 80, desc: "Schema-first migrations", flavor: "shake" },
    ],
  },
];

const stats = [
  { value: 7, label: "Years shipping", suffix: "+" },
  { value: 42, label: "Weekly deploys", suffix: "" },
  { value: 12, label: "OSS repos", suffix: "" },
  { value: 99, label: "Lighthouse", suffix: "" },
];

export default function About() {
  return (
    <section
      id="about"
      className="relative z-10 px-4 py-32 sm:px-8 sm:py-44"
    >
      <SectionWipe />
      <div className="mx-auto max-w-7xl">
        {/* About */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ duration: 0.5 }}
          className="mb-14 flex items-center gap-4 font-mono text-xs uppercase tracking-[0.3em] text-ink-100/85"
        >
          <span className="h-px w-12 bg-accent/60" />
          <ScrambleText text="About / 02" duration={1.0} />
        </motion.div>

        <div className="grid gap-16 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <motion.h2
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.7 }}
              className="font-display text-[clamp(2.25rem,5vw,4.5rem)] font-extrabold leading-[0.95] tracking-tightest text-ink-50"
            >
              I treat the product surface as the most important system in the
              stack
              <span className="text-accent">.</span>
            </motion.h2>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.7, delay: 0.1 }}
              className="mt-10 max-w-2xl text-lg leading-relaxed text-ink-100/85"
            >
              I lead end-to-end product work — from architecting Postgres
              schemas and queue topologies, to obsessing over the 16ms it takes
              a button to feel right. I bring startup velocity to design-led
              teams that want both rigor and joy in the result.
            </motion.p>
          </div>

          <div className="lg:col-span-4">
            <div className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-ink-100/15 bg-ink-100/10">
              {stats.map((s, i) => (
                <motion.div
                  key={s.label}
                  initial={{ opacity: 0 }}
                  whileInView={{ opacity: 1 }}
                  viewport={{ once: true, amount: 0.4 }}
                  transition={{ duration: 0.5, delay: i * 0.08 }}
                  className="bg-ink-800 p-6"
                >
                  <p className="font-display text-4xl font-extrabold tracking-tight text-ink-50">
                    <CountUp to={s.value} duration={1.6} />
                    {s.suffix}
                  </p>
                  <p className="mt-2 text-[11px] uppercase tracking-[0.18em] text-ink-100/85">
                    {s.label}
                  </p>
                </motion.div>
              ))}
            </div>

            <p className="mt-8 max-w-xs text-sm leading-relaxed text-ink-100/85">
              Currently freelance. Open to senior IC and lead roles for product
              teams who care about the craft.
            </p>
          </div>
        </div>

        {/* Skill categories */}
        <div className="mt-24">
          <p className="mb-10 font-mono text-xs uppercase tracking-[0.3em] text-ink-100/80">
            — Stack &amp; tooling
          </p>
          <div className="grid gap-6 md:grid-cols-3">
            {categories.map((cat, i) => (
              <SkillCard key={cat.name} cat={cat} i={i} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function SkillCard({ cat, i }: { cat: Category; i: number }) {
  const [hovering, setHovering] = useState(false);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.3 }}
      transition={{ duration: 0.6, delay: i * 0.08 }}
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
      className="group relative overflow-hidden rounded-2xl border border-ink-100/15 bg-ink-800 p-6 transition-colors hover:border-accent/40 card-elev"
    >
      <LazyMount
        className="aspect-square w-full"
        fallback={<SkillIcoFallback />}
      >
        <div className="h-full w-full" data-cursor-canvas="true">
          <SkillIco detail={cat.detail} hovering={hovering} />
        </div>
      </LazyMount>
      <div className="mt-4">
        <h3 className="font-display text-xl font-bold text-ink-50">
          {cat.name}
        </h3>
        <ul className="mt-4 flex flex-col gap-3">
          {cat.skills.map((s, idx) => (
            <SkillRow key={s.name} skill={s} delay={idx * 80} />
          ))}
        </ul>
      </div>

      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-1/3 -right-1/3 h-2/3 w-2/3 rounded-full opacity-0 blur-3xl transition-opacity duration-700 group-hover:opacity-50"
        style={{
          background:
            "radial-gradient(circle, rgb(var(--accent)) 0%, transparent 65%)",
        }}
      />
    </motion.div>
  );
}

function SkillRow({ skill, delay }: { skill: SkillItem; delay: number }) {
  const ref = useRef<HTMLLIElement>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            setInView(true);
            io.disconnect();
          }
        }
      },
      { threshold: 0.4 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <li ref={ref} className="group/skill relative">
      <div className="flex items-center justify-between gap-3 text-sm">
        <span
          className={`inline-flex items-center gap-2 text-ink-100/95 ${flavorClass(skill.flavor)}`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-accent" />
          {skill.name}
        </span>
        <span className="font-mono text-[10px] tabular-nums text-ink-100/70">
          {skill.level}
        </span>
      </div>
      <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-ink-100/15">
        <span
          className="block h-full rounded-full bg-accent"
          style={{
            width: inView ? `${skill.level}%` : "0%",
            transition: `width 1100ms cubic-bezier(0.22,1,0.36,1) ${delay}ms`,
            boxShadow: "0 0 8px rgb(var(--accent) / 0.5)",
          }}
        />
      </div>

      {/* Tooltip on hover */}
      <div
        role="tooltip"
        className="pointer-events-none absolute -top-9 left-0 z-10 origin-bottom-left scale-95 rounded-md border border-ink-100/15 bg-ink-900/95 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-100/95 opacity-0 transition-all duration-200 group-hover/skill:scale-100 group-hover/skill:opacity-100"
        style={{
          boxShadow: "0 8px 20px rgba(0,0,0,0.35)",
        }}
      >
        {skill.desc}
      </div>
    </li>
  );
}

function flavorClass(f: SkillItem["flavor"]) {
  switch (f) {
    case "bounce":
      return "transition-transform duration-300 group-hover/skill:-translate-y-0.5";
    case "spin":
      return "transition-transform duration-500 [&>span:first-child]:transition-transform [&>span:first-child]:duration-500 group-hover/skill:[&>span:first-child]:rotate-180";
    case "shake":
      return "[&>span:first-child]:transition-transform group-hover/skill:[&>span:first-child]:animate-[shake_400ms_ease-in-out]";
  }
}
