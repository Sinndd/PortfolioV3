"use client";

import { useEffect, useState } from "react";

const sections = [
  { id: "top", label: "Hero" },
  { id: "about", label: "About" },
  { id: "work", label: "Work" },
  { id: "contact", label: "Contact" },
];

export default function SectionRail() {
  const [active, setActive] = useState("top");

  useEffect(() => {
    if (typeof window === "undefined") return;

    const observers: IntersectionObserver[] = [];
    const visibility = new Map<string, number>();

    for (const s of sections) {
      const el = document.getElementById(s.id);
      if (!el) continue;
      const io = new IntersectionObserver(
        (entries) => {
          for (const e of entries) {
            visibility.set(s.id, e.intersectionRatio);
          }
          // pick the most-visible section
          let best = "top";
          let bestRatio = 0;
          for (const [id, ratio] of visibility) {
            if (ratio > bestRatio) {
              bestRatio = ratio;
              best = id;
            }
          }
          if (bestRatio > 0) setActive(best);
        },
        { threshold: [0.15, 0.35, 0.55, 0.75] }
      );
      io.observe(el);
      observers.push(io);
    }

    return () => observers.forEach((o) => o.disconnect());
  }, []);

  return (
    <nav
      aria-label="Section navigation"
      className="pointer-events-auto fixed right-3 top-1/2 z-[60] hidden -translate-y-1/2 flex-col items-center gap-3 lg:flex"
    >
      {sections.map((s) => {
        const isActive = active === s.id;
        return (
          <a
            key={s.id}
            href={`#${s.id}`}
            data-cursor="click"
            className="group relative flex items-center justify-end gap-3 py-1"
          >
            <span
              className="font-mono text-[10px] uppercase tracking-[0.22em] text-ink-100/0 transition-all duration-300 group-hover:text-ink-100/85"
            >
              {s.label}
            </span>
            <span
              className="relative block h-2 w-2 rounded-full transition-all duration-300"
              style={{
                background: isActive
                  ? "rgb(var(--accent))"
                  : "rgb(var(--ink-100) / 0.35)",
                boxShadow: isActive
                  ? "0 0 12px rgb(var(--accent) / 0.7)"
                  : "none",
                transform: isActive ? "scale(1.4)" : "scale(1)",
              }}
            />
          </a>
        );
      })}
    </nav>
  );
}
