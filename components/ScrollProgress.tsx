"use client";

import { useEffect, useRef } from "react";

export default function ScrollProgress() {
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    let raf = 0;

    const update = () => {
      const max =
        document.documentElement.scrollHeight -
        document.documentElement.clientHeight;
      const p = max > 0 ? Math.min(1, window.scrollY / max) : 0;
      if (barRef.current) {
        barRef.current.style.transform = `scaleX(${p})`;
      }
      raf = requestAnimationFrame(update);
    };
    raf = requestAnimationFrame(update);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-x-0 top-0 z-[120] h-[2px] bg-transparent"
    >
      <div
        ref={barRef}
        className="h-full origin-left bg-accent"
        style={{
          transform: "scaleX(0)",
          transition: "transform 80ms linear",
          boxShadow: "0 0 12px rgb(var(--accent) / 0.7)",
        }}
      />
    </div>
  );
}
