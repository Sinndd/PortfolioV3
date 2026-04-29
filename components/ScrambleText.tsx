"use client";

import { useEffect, useRef, useState } from "react";

const CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%&*";

type Props = {
  text: string;
  duration?: number;
  className?: string;
  startOnView?: boolean;
};

export default function ScrambleText({
  text,
  duration = 1.2,
  className,
  startOnView = true,
}: Props) {
  const [out, setOut] = useState(text);
  const ref = useRef<HTMLSpanElement>(null);
  const startedRef = useRef(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setOut(text);
      return;
    }

    let raf = 0;
    let start = 0;

    const run = () => {
      if (startedRef.current) return;
      startedRef.current = true;
      const startTime = performance.now();
      start = startTime;
      const total = duration * 1000;

      const step = (now: number) => {
        const t = Math.min(1, (now - start) / total);
        // each char locks in at progress > i / length (with slight stagger)
        const lockPerChar = 1 / Math.max(1, text.length);
        let result = "";
        for (let i = 0; i < text.length; i++) {
          const ch = text[i];
          const lockAt = i * lockPerChar * 0.8;
          if (t > lockAt + lockPerChar * 0.6) {
            result += ch;
          } else if (ch === " ") {
            result += " ";
          } else {
            result += CHARS[Math.floor(Math.random() * CHARS.length)];
          }
        }
        setOut(result);
        if (t < 1) raf = requestAnimationFrame(step);
        else setOut(text);
      };
      raf = requestAnimationFrame(step);
    };

    if (!startOnView) {
      run();
      return () => cancelAnimationFrame(raf);
    }

    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            run();
            io.disconnect();
          }
        }
      },
      { threshold: 0.4 }
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [text, duration, startOnView]);

  return (
    <span ref={ref} className={className}>
      {out}
    </span>
  );
}
