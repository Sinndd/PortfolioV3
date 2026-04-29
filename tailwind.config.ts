import type { Config } from "tailwindcss";

const ink = (n: number) => `rgb(var(--ink-${n}) / <alpha-value>)`;

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  // No automatic dark mode — the [data-theme] attribute on <html>
  // flips CSS vars used by every utility below.
  theme: {
    extend: {
      colors: {
        ink: {
          DEFAULT: ink(900),
          50: ink(50),
          100: ink(100),
          200: ink(200),
          300: ink(300),
          400: ink(400),
          500: ink(500),
          600: ink(600),
          700: ink(700),
          800: ink(800),
          900: ink(900),
        },
        accent: {
          DEFAULT: "rgb(var(--accent) / <alpha-value>)",
          soft: "rgb(var(--accent-soft) / <alpha-value>)",
          deep: "rgb(var(--accent-deep) / <alpha-value>)",
        },
      },
      fontFamily: {
        display: ["var(--font-syne)", "ui-sans-serif", "system-ui", "sans-serif"],
        body: ["var(--font-manrope)", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
      letterSpacing: {
        tightest: "-0.06em",
        crush: "-0.08em",
      },
      fontSize: {
        "10xl": ["10rem", { lineHeight: "0.9", letterSpacing: "-0.06em" }],
        "11xl": ["12rem", { lineHeight: "0.9", letterSpacing: "-0.07em" }],
      },
      backgroundImage: {
        "grid-faint":
          "linear-gradient(to right, rgb(var(--grid) / 0.06) 1px, transparent 1px), linear-gradient(to bottom, rgb(var(--grid) / 0.06) 1px, transparent 1px)",
      },
      transitionTimingFunction: {
        "out-quint": "cubic-bezier(0.22, 1, 0.36, 1)",
      },
    },
  },
  plugins: [],
};

export default config;
