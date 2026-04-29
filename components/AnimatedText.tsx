"use client";

import { motion, useInView, Variants } from "framer-motion";
import { useRef } from "react";
import { cn } from "@/lib/utils";

type Props = {
  text: string;
  className?: string;
  charClassName?: string;
  delay?: number;
  stagger?: number;
  once?: boolean;
  as?: "h1" | "h2" | "h3" | "p" | "span";
};

const container: Variants = {
  hidden: {},
  visible: (custom: { stagger: number; delay: number }) => ({
    transition: {
      staggerChildren: custom.stagger,
      delayChildren: custom.delay,
    },
  }),
};

const child: Variants = {
  hidden: { y: "115%", opacity: 0 },
  visible: {
    y: "0%",
    opacity: 1,
    transition: { type: "spring", damping: 22, stiffness: 200, mass: 0.5 },
  },
};

export default function AnimatedText({
  text,
  className,
  charClassName,
  delay = 0,
  stagger = 0.04,
  once = true,
  as = "span",
}: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once, amount: 0.4 });
  const Tag = as as any;
  const words = text.split(" ");

  return (
    <Tag className={cn("inline-block", className)}>
      <motion.span
        ref={ref}
        aria-label={text}
        className="inline-block"
        variants={container}
        initial="hidden"
        animate={inView ? "visible" : "hidden"}
        custom={{ stagger, delay }}
      >
        {words.map((word, wi) => (
          <span
            key={`${word}-${wi}`}
            aria-hidden
            className="inline-block overflow-hidden align-bottom whitespace-nowrap"
            style={{ marginRight: "0.25em" }}
          >
            {word.split("").map((ch, ci) => (
              <motion.span
                key={`${ch}-${ci}`}
                className={cn("inline-block", charClassName)}
                variants={child}
              >
                {ch}
              </motion.span>
            ))}
          </span>
        ))}
      </motion.span>
    </Tag>
  );
}
