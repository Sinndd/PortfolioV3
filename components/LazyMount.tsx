"use client";

import { ReactNode, useEffect, useRef, useState } from "react";

/**
 * Mounts `children` only after the wrapping element enters the viewport.
 * Used to keep WebGL contexts on cards from being created until they're
 * actually needed — browsers cap active contexts (~16 in Chrome) and
 * killing the oldest causes "WebGLRenderer: Context Lost" errors mid-page.
 */
export default function LazyMount({
  children,
  fallback = null,
  rootMargin = "200px",
  className,
}: {
  children: ReactNode;
  fallback?: ReactNode;
  rootMargin?: string;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || visible) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            setVisible(true);
            io.disconnect();
            break;
          }
        }
      },
      { rootMargin, threshold: 0.05 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [rootMargin, visible]);

  return (
    <div ref={ref} className={className}>
      {visible ? children : fallback}
    </div>
  );
}
