"use client";

import { ReactNode, useRef, useState, MouseEvent } from "react";
import { cn } from "@/lib/utils";

type Ripple = { id: number; x: number; y: number; size: number };

type Props = {
  children: ReactNode;
  href?: string;
  onClick?: (e: MouseEvent<HTMLButtonElement | HTMLAnchorElement>) => void;
  variant?: "primary" | "ghost";
  className?: string;
  type?: "button" | "submit";
  ariaLabel?: string;
  /** When true, shows three-dot loading animation and disables clicks. */
  loading?: boolean;
  /** When loading, optional accessible label (e.g. "Submitting…") */
  loadingLabel?: string;
};

/**
 * Premium button: clip-path fill from left on hover (primary variant) plus
 * a Material-like radial ripple originating from the click point. Renders
 * as <a> when href is provided, else <button>.
 */
export default function RippleButton({
  children,
  href,
  onClick,
  variant = "primary",
  className,
  type = "button",
  ariaLabel,
  loading = false,
  loadingLabel,
}: Props) {
  const ref = useRef<HTMLAnchorElement | HTMLButtonElement>(null);
  const [ripples, setRipples] = useState<Ripple[]>([]);

  const handle = (e: MouseEvent<HTMLAnchorElement | HTMLButtonElement>) => {
    if (loading) {
      e.preventDefault();
      return;
    }
    const el = ref.current;
    if (el) {
      const rect = el.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const size =
        Math.max(rect.width, rect.height) * 1.4 || 240;
      const id = Date.now() + Math.random();
      setRipples((r) => [...r, { id, x, y, size }]);
      setTimeout(
        () => setRipples((r) => r.filter((rp) => rp.id !== id)),
        650
      );
    }
    if (onClick) onClick(e);
  };

  const baseClasses =
    "group relative inline-flex items-center gap-2 overflow-hidden rounded-full px-6 py-3.5 text-sm font-semibold uppercase tracking-[0.18em] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-ink-900";
  const variants = {
    primary: cn(
      "bg-accent text-white shadow-[0_0_30px_rgb(var(--accent)/0.45)]",
      "hover:shadow-[0_0_45px_rgb(var(--accent)/0.65)]"
    ),
    ghost: cn(
      "border border-ink-100/30 text-ink-50",
      "hover:border-accent hover:text-accent"
    ),
  };

  const content = (
    <>
      {/* Hover-fill (primary only): light wash sweeping in from left */}
      {variant === "primary" && (
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 origin-left scale-x-0 rounded-full bg-white/15 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-x-100"
        />
      )}
      {/* Ripples */}
      {ripples.map((r) => (
        <span
          key={r.id}
          aria-hidden
          className="pointer-events-none absolute rounded-full"
          style={{
            left: r.x - r.size / 2,
            top: r.y - r.size / 2,
            width: r.size,
            height: r.size,
            background:
              variant === "primary"
                ? "rgba(255,255,255,0.35)"
                : "rgb(var(--accent) / 0.25)",
            animation: "ripple 600ms cubic-bezier(0.22, 1, 0.36, 1) forwards",
          }}
        />
      ))}
      <span
        className="relative z-[1] inline-flex items-center gap-2 transition-opacity duration-200"
        style={{ opacity: loading ? 0 : 1 }}
        aria-hidden={loading}
      >
        {children}
      </span>
      {loading && (
        <span
          className="absolute inset-0 z-[1] flex items-center justify-center gap-1.5"
          role="status"
          aria-live="polite"
        >
          <span className="sr-only">{loadingLabel ?? "Loading"}</span>
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              aria-hidden
              className="block h-1.5 w-1.5 rounded-full"
              style={{
                background: variant === "primary" ? "#fff" : "rgb(var(--accent))",
                animation: `dotBounce 1.1s ease-in-out ${i * 140}ms infinite`,
              }}
            />
          ))}
        </span>
      )}
    </>
  );

  const stateClass = loading ? "pointer-events-none cursor-progress" : "";

  if (href) {
    return (
      <a
        ref={ref as React.RefObject<HTMLAnchorElement>}
        href={loading ? undefined : href}
        onClick={handle}
        aria-label={ariaLabel}
        aria-busy={loading || undefined}
        data-cursor="click"
        className={cn(baseClasses, variants[variant], stateClass, className)}
      >
        {content}
      </a>
    );
  }
  return (
    <button
      ref={ref as React.RefObject<HTMLButtonElement>}
      type={type}
      onClick={handle}
      disabled={loading}
      aria-label={ariaLabel}
      aria-busy={loading || undefined}
      data-cursor="click"
      className={cn(baseClasses, variants[variant], stateClass, className)}
    >
      {content}
    </button>
  );
}
