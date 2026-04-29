"use client";

import { motion } from "framer-motion";
import dynamic from "next/dynamic";
import { useState } from "react";
import ScrambleText from "./ScrambleText";
import SectionWipe from "./SectionWipe";
import LazyMount from "./LazyMount";
import { showToast } from "./Toaster";

const WarpTunnel = dynamic(() => import("./three/WarpTunnel"), {
  ssr: false,
  loading: () => null,
});

const socials = [
  {
    label: "GitHub",
    href: "https://github.com",
    handle: "@nathandelestre",
    color: "#a371f7",
  },
  {
    label: "Twitter / X",
    href: "https://x.com",
    handle: "@nathandelestre",
    color: "#1d9bf0",
  },
  {
    label: "Read.cv",
    href: "https://read.cv",
    handle: "/nathandelestre",
    color: "#fb923c",
  },
  {
    label: "LinkedIn",
    href: "https://linkedin.com",
    handle: "/in/nathandelestre",
    color: "#0a66c2",
  },
];

const EMAIL = "delestre.nathan@gmail.com";

export default function Contact() {
  return (
    <section
      id="contact"
      className="relative z-10 overflow-hidden px-4 py-32 sm:px-8 sm:py-44"
    >
      <LazyMount
        className="pointer-events-none absolute inset-0 -z-10"
        rootMargin="400px"
      >
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{ opacity: 0.7 }}
        >
          <WarpTunnel lineCount={220} />
        </div>
      </LazyMount>

      <div
        aria-hidden
        className="crt-scan pointer-events-none absolute inset-0 -z-10 opacity-50"
      />

      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background:
            "radial-gradient(ellipse at center, transparent 30%, rgb(var(--ink-900) / 0.85) 80%)",
        }}
      />

      <SectionWipe />
      <div className="mx-auto max-w-7xl">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ duration: 0.5 }}
          className="mb-12 flex items-center gap-4 font-mono text-xs uppercase tracking-[0.3em] text-ink-100/85"
        >
          <span className="h-px w-12 bg-accent/60" />
          <ScrambleText text="Contact / 04" duration={1.0} />
        </motion.div>

        <motion.h2
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.7 }}
          className="font-display text-[clamp(3rem,10vw,9rem)] font-extrabold leading-[0.85] tracking-crush text-ink-50 text-glow"
        >
          Let&apos;s build
          <br />
          something
          <span className="text-accent">.</span>
        </motion.h2>

        <div className="mt-16 grid gap-12 lg:grid-cols-2">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.3em] text-ink-100/85">
              — Project in mind?
            </p>
            <p className="mt-4 max-w-md text-lg leading-relaxed text-ink-100/90">
              I&apos;m booking work for late summer 2026. Tell me about your
              product, your team, and what you wish were already shipping.
            </p>

            <EmailRow />
          </div>

          <div>
            <p className="font-mono text-xs uppercase tracking-[0.3em] text-ink-100/85">
              — Elsewhere
            </p>
            <ul className="mt-4 divide-y divide-ink-100/15">
              {socials.map((s, i) => (
                <SocialRow key={s.label} s={s} i={i} />
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

function SocialRow({
  s,
  i,
}: {
  s: { label: string; href: string; handle: string; color: string };
  i: number;
}) {
  const [hover, setHover] = useState(false);
  return (
    <motion.li
      initial={{ opacity: 0, y: 8 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.4 }}
      transition={{ duration: 0.5, delay: i * 0.06 }}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      <a
        href={s.href}
        target="_blank"
        rel="noopener noreferrer"
        data-cursor="open"
        className="group flex items-center justify-between py-4 text-base transition-colors sm:text-lg"
        style={{
          color: hover ? s.color : "rgb(var(--ink-100))",
          transition: "color 280ms cubic-bezier(0.22,1,0.36,1)",
        }}
      >
        <span>{s.label}</span>
        <span
          className="flex items-center gap-3"
          style={{
            color: hover ? s.color : "rgb(var(--ink-100) / 0.75)",
            transition: "color 280ms cubic-bezier(0.22,1,0.36,1)",
          }}
        >
          {s.handle}
          <svg
            width="14"
            height="14"
            viewBox="0 0 14 14"
            className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
          >
            <path
              d="M4 10L10 4M10 4H6M10 4V8"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          </svg>
        </span>
      </a>
    </motion.li>
  );
}

function EmailRow() {
  const [hover, setHover] = useState(false);

  const onClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    try {
      await navigator.clipboard.writeText(EMAIL);
      showToast("Email copied to clipboard");
    } catch {
      // Fallback: open mailto
      window.location.href = `mailto:${EMAIL}`;
    }
  };

  return (
    <button
      type="button"
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      data-cursor="copy"
      aria-label={`Copy email ${EMAIL} to clipboard`}
      className="group mt-10 inline-flex items-center gap-3 border-b border-ink-100/30 pb-2 font-display text-2xl font-semibold text-ink-50 transition-colors hover:border-accent hover:text-accent sm:text-3xl"
    >
      <span className="relative">
        <span className="block transition-opacity duration-300" style={{ opacity: hover ? 0 : 1 }}>
          {EMAIL}
        </span>
        <span
          className="absolute inset-0 transition-opacity duration-300"
          style={{ opacity: hover ? 1 : 0 }}
        >
          Copy email
        </span>
      </span>
      <svg
        width="18"
        height="18"
        viewBox="0 0 18 18"
        className="transition-transform duration-500 group-hover:rotate-45"
      >
        <path
          d="M5 13H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v1M7 16h7a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2z"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </svg>
    </button>
  );
}
