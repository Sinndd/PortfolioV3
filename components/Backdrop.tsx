"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

const BackgroundField = dynamic(() => import("./three/BackgroundField"), {
  ssr: false,
  loading: () => null,
});

export default function Backdrop() {
  const [enabled, setEnabled] = useState(false);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    try {
      const c = document.createElement("canvas");
      const gl =
        (c.getContext("webgl2") as WebGL2RenderingContext | null) ||
        (c.getContext("webgl") as WebGLRenderingContext | null);
      if (!gl) return;
      setEnabled(true);
    } catch {}
  }, []);

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      <div
        className="absolute inset-0 bg-grid-faint opacity-40"
        style={{ backgroundSize: "80px 80px" }}
      />

      {enabled && !reduced && (
        <div className="absolute inset-0">
          <BackgroundField count={1800} reduced={reduced} />
        </div>
      )}

      {/* Soft accent glow */}
      <div
        className="absolute -top-1/3 left-1/2 h-[60vmax] w-[80vmax] -translate-x-1/2 rounded-full blur-3xl"
        style={{
          opacity: 0.1,
          background:
            "radial-gradient(circle, rgb(var(--accent)) 0%, transparent 60%)",
        }}
      />

      <div
        className="absolute inset-x-0 bottom-0 h-[40vmax]"
        style={{
          background:
            "radial-gradient(ellipse at bottom, rgb(var(--accent-soft) / 0.05), transparent 60%)",
        }}
      />
    </div>
  );
}
