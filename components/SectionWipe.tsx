"use client";

import { motion } from "framer-motion";

/**
 * Thin blue line that wipes across the top of a section before its content
 * appears. Origin: left. Used as a visual section divider.
 */
export default function SectionWipe({
  className = "",
}: {
  className?: string;
}) {
  return (
    <motion.div
      aria-hidden
      initial={{ scaleX: 0 }}
      whileInView={{ scaleX: 1 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      className={`mx-auto mb-12 hidden h-px w-full max-w-7xl origin-left bg-accent/50 sm:block ${className}`}
      style={{ boxShadow: "0 0 12px rgb(var(--accent) / 0.45)" }}
    />
  );
}
