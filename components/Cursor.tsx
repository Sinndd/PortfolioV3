"use client";

import { useEffect, useRef, useState } from "react";

type CursorMode = "default" | "hover" | "canvas";
type Burst = { id: number; x: number; y: number };

const LERP = 0.18; // outer ring lerp factor (~0.08 in spec is too laggy here)
const BURST_LINES = 6;

/**
 * Multi-state custom cursor:
 *  - default: small filled dot + outer ring (mix-blend-mode: difference)
 *  - hover:   ring expands, fills blue, label appears (VIEW/CLICK/OPEN)
 *  - canvas:  blue crosshair with scanning animation
 *  - drag:    ring squishes in direction of motion + rotates with velocity
 *  - click:   6 radial lines burst & fade out
 */
export default function Cursor() {
  const [enabled, setEnabled] = useState(false);
  const [bursts, setBursts] = useState<Burst[]>([]);
  const [label, setLabel] = useState<string>("");
  const [mode, setMode] = useState<CursorMode>("default");

  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const crosshairRef = useRef<HTMLDivElement>(null);

  const target = useRef({ x: -100, y: -100 });
  const ringPos = useRef({ x: -100, y: -100 });
  const lastTarget = useRef({ x: -100, y: -100, t: 0 });
  const velocity = useRef({ vx: 0, vy: 0, speed: 0 });
  const isMouseDown = useRef(false);
  const modeRef = useRef<CursorMode>("default");
  const labelRef = useRef<string>("");
  const magneticEl = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const fine =
      window.matchMedia("(hover: hover) and (pointer: fine)").matches &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!fine) return;

    setEnabled(true);
    document.body.classList.add("has-custom-cursor");

    const onMove = (e: MouseEvent) => {
      target.current.x = e.clientX;
      target.current.y = e.clientY;
    };

    const findCursorIntent = (
      el: HTMLElement
    ): { mode: CursorMode; label: string; el: HTMLElement } | null => {
      const interactive = el.closest(
        "a, button, [role='button'], [data-cursor]"
      ) as HTMLElement | null;
      if (interactive) {
        const cursorAttr = interactive.dataset.cursor;
        let label = "";
        let nextMode: CursorMode = "hover";
        if (cursorAttr === "view") label = "VIEW";
        else if (cursorAttr === "open") label = "OPEN";
        else if (cursorAttr === "click") label = "CLICK";
        else if (cursorAttr === "copy") label = "COPY";
        else if (cursorAttr === "canvas") {
          nextMode = "canvas";
          label = "";
        } else {
          // generic: figure out from element type
          if (interactive.tagName === "A") label = "OPEN";
          else label = "CLICK";
        }
        return { mode: nextMode, label, el: interactive };
      }
      // Outside interactive — check if hovering a canvas (for crosshair)
      const canvasParent = el.closest("[data-cursor-canvas='true']");
      if (canvasParent) {
        return {
          mode: "canvas",
          label: "",
          el: canvasParent as HTMLElement,
        };
      }
      return null;
    };

    const onOver = (e: MouseEvent) => {
      const t = e.target as HTMLElement;
      const intent = findCursorIntent(t);
      if (!intent) {
        modeRef.current = "default";
        labelRef.current = "";
        magneticEl.current = null;
        setMode("default");
        setLabel("");
        return;
      }
      modeRef.current = intent.mode;
      labelRef.current = intent.label;
      magneticEl.current = intent.mode === "hover" ? intent.el : null;
      setMode(intent.mode);
      setLabel(intent.label);
    };

    const onDown = () => {
      isMouseDown.current = true;
    };
    const onUp = () => {
      isMouseDown.current = false;
    };

    const onClick = (e: MouseEvent) => {
      const id = Date.now() + Math.random();
      setBursts((b) => [...b, { id, x: e.clientX, y: e.clientY }]);
      setTimeout(() => {
        setBursts((b) => b.filter((x) => x.id !== id));
      }, 500);
    };

    const onLeave = () => {
      target.current.x = -100;
      target.current.y = -100;
    };

    window.addEventListener("mousemove", onMove);
    document.addEventListener("mouseover", onOver);
    window.addEventListener("mousedown", onDown);
    window.addEventListener("mouseup", onUp);
    window.addEventListener("click", onClick);
    document.addEventListener("mouseleave", onLeave);

    let raf = 0;
    const tick = (now: number) => {
      let { x: tx, y: ty } = target.current;

      // Magnetic pull on hovered interactive element
      const mag = magneticEl.current;
      if (mag && modeRef.current === "hover") {
        const r = mag.getBoundingClientRect();
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        // 0.18 pull
        tx = tx + (cx - tx) * 0.16;
        ty = ty + (cy - ty) * 0.16;
        // Move element toward cursor (max 8px offset)
        const dx = (target.current.x - cx) * 0.12;
        const dy = (target.current.y - cy) * 0.12;
        const ox = Math.max(-8, Math.min(8, dx));
        const oy = Math.max(-8, Math.min(8, dy));
        mag.style.transform = `translate(${ox}px, ${oy}px)`;
        mag.style.transition = "transform 250ms cubic-bezier(0.22,1,0.36,1)";
      }

      // Outer ring lerps toward target
      ringPos.current.x += (tx - ringPos.current.x) * LERP;
      ringPos.current.y += (ty - ringPos.current.y) * LERP;

      // Velocity tracking for drag squish
      const dt = Math.max(1, now - lastTarget.current.t);
      const vx = (tx - lastTarget.current.x) / dt; // px/ms
      const vy = (ty - lastTarget.current.y) / dt;
      const speed = Math.sqrt(vx * vx + vy * vy);
      velocity.current.vx = vx;
      velocity.current.vy = vy;
      velocity.current.speed = speed;
      lastTarget.current.x = tx;
      lastTarget.current.y = ty;
      lastTarget.current.t = now;

      // Apply transforms to dot + ring
      const dot = dotRef.current;
      const ring = ringRef.current;
      const cross = crosshairRef.current;

      const m = modeRef.current;
      const isHover = m === "hover";
      const isCanvas = m === "canvas";
      const dragging = isMouseDown.current;
      const fast = speed * 12; // 0..~3 normalized

      if (dot) {
        const dotSize = isHover || isCanvas ? 0 : 8;
        dot.style.opacity = isHover || isCanvas ? "0" : "1";
        dot.style.width = `${dotSize}px`;
        dot.style.height = `${dotSize}px`;
        dot.style.transform = `translate(${tx}px, ${ty}px) translate(-50%, -50%)`;
      }

      if (ring) {
        ring.style.opacity = isCanvas ? "0" : "1";
        const ringSize = isHover ? 64 : 32;
        ring.style.width = `${ringSize}px`;
        ring.style.height = `${ringSize}px`;
        ring.style.background = isHover
          ? "rgb(var(--accent) / 0.18)"
          : "transparent";
        ring.style.borderColor = isHover
          ? "rgb(var(--accent))"
          : "currentColor";
        // Drag squish: scaleX up, scaleY down — rotate to direction
        let sx = 1;
        let sy = 1;
        let rot = 0;
        if (dragging && fast > 0.05) {
          sx = 1 + Math.min(0.4, fast * 0.18);
          sy = 1 - Math.min(0.3, fast * 0.13);
          rot = Math.atan2(vy, vx) * (180 / Math.PI);
        }
        ring.style.transform = `translate(${ringPos.current.x}px, ${ringPos.current.y}px) translate(-50%, -50%) rotate(${rot}deg) scale(${sx}, ${sy})`;
      }

      if (cross) {
        cross.style.opacity = isCanvas ? "1" : "0";
        cross.style.transform = `translate(${tx}px, ${ty}px) translate(-50%, -50%)`;
      }

      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseover", onOver);
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("mouseup", onUp);
      window.removeEventListener("click", onClick);
      document.removeEventListener("mouseleave", onLeave);
      document.body.classList.remove("has-custom-cursor");
    };
  }, []);

  // Reset magnetic transform when mode changes off hover
  useEffect(() => {
    if (mode !== "hover" && magneticEl.current) {
      magneticEl.current.style.transform = "";
      magneticEl.current = null;
    }
  }, [mode]);

  if (!enabled) return null;

  return (
    <>
      {/* Inner dot */}
      <div
        ref={dotRef}
        aria-hidden
        className="pointer-events-none fixed left-0 top-0 z-[9999] rounded-full bg-white"
        style={{
          width: 8,
          height: 8,
          mixBlendMode: "difference",
          willChange: "transform, width, height, opacity",
          transition: "width 200ms cubic-bezier(0.22,1,0.36,1), height 200ms cubic-bezier(0.22,1,0.36,1), opacity 200ms ease",
        }}
      />

      {/* Outer ring */}
      <div
        ref={ringRef}
        aria-hidden
        className="pointer-events-none fixed left-0 top-0 z-[9999] flex items-center justify-center rounded-full border"
        style={{
          width: 32,
          height: 32,
          color: "white",
          borderColor: "currentColor",
          mixBlendMode: "difference",
          willChange: "transform, width, height, background, border-color",
          transition:
            "width 220ms cubic-bezier(0.22,1,0.36,1), height 220ms cubic-bezier(0.22,1,0.36,1), background 220ms ease, border-color 220ms ease",
        }}
      >
        {label && mode === "hover" && (
          <span className="select-none font-mono text-[9px] font-semibold uppercase tracking-[0.18em] text-white">
            {label}
          </span>
        )}
      </div>

      {/* Canvas crosshair */}
      <div
        ref={crosshairRef}
        aria-hidden
        className="pointer-events-none fixed left-0 top-0 z-[9999] h-12 w-12"
        style={{
          opacity: 0,
          willChange: "transform, opacity",
          transition: "opacity 200ms ease",
        }}
      >
        <span
          className="absolute left-1/2 top-1/2 h-px w-12 -translate-x-1/2 -translate-y-1/2 bg-accent-soft"
          style={{ boxShadow: "0 0 8px rgb(var(--accent) / 0.7)" }}
        />
        <span
          className="absolute left-1/2 top-1/2 h-12 w-px -translate-x-1/2 -translate-y-1/2 bg-accent-soft"
          style={{ boxShadow: "0 0 8px rgb(var(--accent) / 0.7)" }}
        />
        <span
          className="absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-accent-soft"
          style={{
            animation: "scanPulse 1.4s ease-in-out infinite",
          }}
        />
        <style jsx>{`
          @keyframes scanPulse {
            0%, 100% {
              transform: translate(-50%, -50%) scale(1);
              opacity: 1;
            }
            50% {
              transform: translate(-50%, -50%) scale(2.2);
              opacity: 0.3;
            }
          }
        `}</style>
      </div>

      {/* Click bursts */}
      {bursts.map((b) => (
        <div
          key={b.id}
          aria-hidden
          className="pointer-events-none fixed z-[9999]"
          style={{ left: b.x, top: b.y, width: 0, height: 0 }}
        >
          {Array.from({ length: BURST_LINES }).map((_, i) => {
            const angle = (i / BURST_LINES) * 360;
            return (
              <span
                key={i}
                className="absolute left-0 top-0 origin-left"
                style={{ transform: `rotate(${angle}deg)` }}
              >
                <span
                  className="block h-px"
                  style={{
                    width: 18,
                    background:
                      "linear-gradient(to right, rgb(var(--accent-soft)), transparent)",
                    boxShadow: "0 0 6px rgb(var(--accent) / 0.7)",
                    animation:
                      "burst 400ms cubic-bezier(0.22,1,0.36,1) forwards",
                  }}
                />
              </span>
            );
          })}
        </div>
      ))}
    </>
  );
}
