import type { Config } from "tailwindcss";

// Values live as CSS variables in app/globals.css; see DESIGN.md for the why.
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-geist-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-geist-mono)", "ui-monospace", "monospace"],
        display: ["var(--font-display-src)", "var(--font-geist-sans)", "sans-serif"],
      },
      colors: {
        night: "#0b0912",
        plum: "#170c33",
        petrol: { DEFAULT: "#4fc9ae", deep: "#06211e" },
        bone: "#efe8d8",
        mist: "#aaa3bd",
        violet: { DEFAULT: "#7043ec", light: "#a78bfa" },
        straw: "#f2cc5c",
        line: "var(--line)",
      },
      spacing: { gutter: "var(--gutter)" },
      transitionTimingFunction: { wing: "cubic-bezier(0.16, 1, 0.3, 1)" },
    },
  },
};
export default config;
