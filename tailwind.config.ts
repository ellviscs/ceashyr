import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/features/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        "ceashyr-mint": "rgb(var(--ceashyr-mint-rgb) / <alpha-value>)",
        "ceashyr-sidebar": "rgb(var(--ceashyr-sidebar-rgb) / <alpha-value>)",
        "ceashyr-cream": "rgb(var(--ceashyr-cream-rgb) / <alpha-value>)",
        "ceashyr-field": "rgb(var(--ceashyr-field-rgb) / <alpha-value>)",
        "ceashyr-border": "var(--ceashyr-border)",
        "ceashyr-border-strong": "var(--ceashyr-border-strong)",
        "ceashyr-ink": "rgb(var(--ceashyr-ink-rgb) / <alpha-value>)",
        "ceashyr-secondary": "rgb(var(--ceashyr-secondary-rgb) / <alpha-value>)",
        "ceashyr-muted": "rgb(var(--ceashyr-muted-rgb) / <alpha-value>)",
        "ceashyr-orange": "rgb(var(--ceashyr-orange-rgb) / <alpha-value>)",
        "ceashyr-orange-hover": "rgb(var(--ceashyr-orange-hover-rgb) / <alpha-value>)",
        "ceashyr-on-orange": "rgb(var(--ceashyr-on-orange-rgb) / <alpha-value>)",
        "ceashyr-peach": "rgb(var(--ceashyr-peach-rgb) / <alpha-value>)",
        "ceashyr-peach-ink": "rgb(var(--ceashyr-peach-ink-rgb) / <alpha-value>)",
        "ceashyr-forest": "rgb(var(--ceashyr-forest-rgb) / <alpha-value>)",
        "ceashyr-forest-hover": "rgb(var(--ceashyr-forest-hover-rgb) / <alpha-value>)",
        "ceashyr-forest-sub": "rgb(var(--ceashyr-forest-sub-rgb) / <alpha-value>)",
        "ceashyr-green": "rgb(var(--ceashyr-green-rgb) / <alpha-value>)",
        "ceashyr-green-soft": "rgb(var(--ceashyr-green-soft-rgb) / <alpha-value>)",
        "ceashyr-amber-bg": "rgb(var(--ceashyr-amber-bg-rgb) / <alpha-value>)",
        "ceashyr-amber-border": "var(--ceashyr-amber-border)",
        "ceashyr-amber-ink": "rgb(var(--ceashyr-amber-ink-rgb) / <alpha-value>)",
        "ceashyr-red": "rgb(var(--ceashyr-red-rgb) / <alpha-value>)",
        "ceashyr-red-soft": "rgb(var(--ceashyr-red-soft-rgb) / <alpha-value>)",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "Instrument Sans", "Segoe UI", "system-ui", "sans-serif"],
        mono: [
          "var(--font-mono)",
          "JetBrains Mono",
          "Cascadia Mono",
          "Consolas",
          "monospace",
        ],
      },
      boxShadow: {
        "ceashyr-card": "var(--ceashyr-shadow-card)",
        "ceashyr-box": "var(--ceashyr-shadow-box)",
        "ceashyr-float": "var(--ceashyr-shadow-float)",
      },
      transitionTimingFunction: {
        ceashyr: "cubic-bezier(0.22, 1, 0.36, 1)",
      },
    },
  },
  plugins: [],
};

export default config;
