"use client";

import { motion } from "framer-motion";
import ProjectCard, { Project } from "./ProjectCard";
import ScrambleText from "./ScrambleText";
import SectionWipe from "./SectionWipe";

const projects: Project[] = [
  {
    index: "01",
    title: "Lumen Studio",
    year: "2025",
    category: "Creative tool",
    blurb:
      "Real-time collaborative canvas for motion designers. CRDT-backed, sub-50ms cursor sync.",
    href: "#",
    tags: ["Next.js", "Yjs", "Postgres"],
  },
  {
    index: "02",
    title: "Pulsewave",
    year: "2025",
    category: "Music platform",
    blurb:
      "Spatial audio explorer with stem isolation and mood-based discovery.",
    href: "#",
    tags: ["React", "Web Audio", "Rust"],
  },
  {
    index: "03",
    title: "Fieldnote",
    year: "2024",
    category: "Productivity",
    blurb:
      "Markdown-first journal that turns your week into a quiet, queryable database.",
    href: "#",
    tags: ["SvelteKit", "SQLite", "Local-first"],
  },
  {
    index: "04",
    title: "Northbound",
    year: "2024",
    category: "Logistics",
    blurb:
      "Routing engine that shaved 18% off last-mile delivery times across 9 metros.",
    href: "#",
    tags: ["Go", "Postgres", "OR-tools"],
  },
  {
    index: "05",
    title: "Atlas Type",
    year: "2023",
    category: "Type foundry",
    blurb:
      "Variable-font playground with live OpenType axes and an export-to-CSS API.",
    href: "#",
    tags: ["TypeScript", "WebGL", "Variable fonts"],
  },
  {
    index: "06",
    title: "Constellate",
    year: "2023",
    category: "Dev tool",
    blurb:
      "tRPC + Zod boilerplate that maps your schema onto a constellation visualizer.",
    href: "#",
    tags: ["Next.js", "tRPC", "D3"],
  },
];

export default function Projects() {
  return (
    <section
      id="work"
      className="relative z-10 px-4 py-24 sm:px-8 sm:py-36"
    >
      <SectionWipe />
      <div className="mx-auto max-w-7xl">
        <div className="mb-14 flex items-end justify-between gap-6">
          <div>
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 0.5 }}
              className="mb-6 flex items-center gap-4 font-mono text-xs uppercase tracking-[0.3em] text-ink-100/70"
            >
              <span className="h-px w-12 bg-accent/50" />
              <ScrambleText text="Work / 03" duration={1.0} />
            </motion.div>
            <motion.h2
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 0.7 }}
              className="font-display text-[clamp(2.5rem,6vw,5rem)] font-extrabold leading-[0.9] tracking-tightest text-ink-50"
            >
              Selected work
              <span className="ml-3 text-[0.6em] font-light text-ink-100/55">
                2023 — 26
              </span>
            </motion.h2>
          </div>

          <a
            href="#"
            className="link-line hidden shrink-0 text-xs font-medium uppercase tracking-[0.2em] text-ink-100/80 transition-colors hover:text-accent sm:inline-block"
          >
            All projects →
          </a>
        </div>

        <div className="grid gap-4 md:grid-cols-2 md:gap-6">
          {projects.map((p, i) => (
            <ProjectCard
              key={p.index}
              project={p}
              delay={(i % 2) * 0.1}
              seed={i * 17.3}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
