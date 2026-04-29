"use client";

import {
  ButtonHTMLAttributes,
  forwardRef,
  ReactNode,
  useRef,
  MouseEvent,
} from "react";
import { motion, useMotionValue, useSpring } from "framer-motion";
import { cn } from "@/lib/utils";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  children: ReactNode;
  strength?: number;
  as?: "button" | "a";
  href?: string;
};

const MagneticButton = forwardRef<HTMLButtonElement, Props>(function MagneticButton(
  { children, strength = 0.4, className, as = "button", href, ...rest },
  forwardedRef
) {
  const ref = useRef<HTMLButtonElement | HTMLAnchorElement | null>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { damping: 16, stiffness: 240, mass: 0.4 });
  const sy = useSpring(y, { damping: 16, stiffness: 240, mass: 0.4 });

  const handleMove = (e: MouseEvent) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    x.set((e.clientX - cx) * strength);
    y.set((e.clientY - cy) * strength);
  };

  const handleLeave = () => {
    x.set(0);
    y.set(0);
  };

  const Comp: any = as === "a" ? motion.a : motion.button;

  return (
    <Comp
      ref={(node: HTMLButtonElement | HTMLAnchorElement | null) => {
        ref.current = node;
        if (typeof forwardedRef === "function") forwardedRef(node as any);
        else if (forwardedRef) (forwardedRef as any).current = node;
      }}
      href={href}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      style={{ x: sx, y: sy }}
      className={cn(
        "relative inline-flex items-center justify-center cursor-pointer select-none",
        className
      )}
      {...(rest as any)}
    >
      {children}
    </Comp>
  );
});

export default MagneticButton;
