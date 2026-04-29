"use client";

import { motion, useScroll, useMotionValueEvent } from "framer-motion";
import { useRef, useState } from "react";

const links = [
  { href: "#work", label: "Work" },
  { href: "#about", label: "About" },
  { href: "#contact", label: "Contact" },
];

export default function Navigation() {
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const lastY = useRef(0);
  const { scrollY } = useScroll();

  useMotionValueEvent(scrollY, "change", (v) => {
    const last = lastY.current;
    const delta = v - last;
    setScrolled(v > 24);
    // Hide on scroll down, reveal on scroll up. Always visible near top.
    if (v < 80) setHidden(false);
    else if (delta > 6) setHidden(true);
    else if (delta < -6) setHidden(false);
    lastY.current = v;
  });

  return (
    <motion.header
      initial={{ y: -24, opacity: 0 }}
      animate={{
        y: hidden ? -80 : 0,
        opacity: hidden ? 0 : 1,
      }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-x-4 top-4 z-50 mx-auto flex max-w-6xl items-center justify-between rounded-full border border-ink-100/10 px-5 py-3 sm:px-6"
      style={{
        background: scrolled
          ? "rgb(var(--ink-800) / 0.7)"
          : "rgb(var(--ink-800) / 0.25)",
        backdropFilter: "blur(16px)",
        WebkitBackdropFilter: "blur(16px)",
      }}
    >
      <a
        href="#top"
        data-cursor="click"
        className="flex items-center gap-3 font-display text-sm font-semibold tracking-tight"
      >
        <span className="grid h-7 w-7 place-items-center rounded-full border border-ink-100/25 font-mono text-[10px] font-bold tracking-[0.1em] text-ink-50">
          ND
        </span>
        <span className="hidden text-ink-50 sm:inline">Nathan Delestre</span>
      </a>

      <nav className="hidden items-center gap-8 md:flex">
        {links.map((l) => (
          <a
            key={l.href}
            href={l.href}
            data-cursor="click"
            className="link-line text-sm font-medium text-ink-100/85 transition-colors hover:text-ink-50"
          >
            {l.label}
          </a>
        ))}
      </nav>

      <a
        href="#contact"
        data-cursor="click"
        className="group inline-flex items-center gap-2 rounded-full border border-ink-100/25 px-4 py-1.5 text-sm font-medium text-ink-50 transition-colors hover:border-accent hover:text-accent"
      >
        <span>Let&apos;s talk</span>
        <svg
          width="12"
          height="12"
          viewBox="0 0 12 12"
          className="transition-transform group-hover:translate-x-0.5"
        >
          <path
            d="M2 6h7M6 3l3 3-3 3"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </svg>
      </a>
    </motion.header>
  );
}
