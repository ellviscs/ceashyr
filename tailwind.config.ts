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
        "ceashyr-mint": "#F7F5F0",
        "ceashyr-sidebar": "#F2EFE9",
        "ceashyr-cream": "#FDFBF7",
        "ceashyr-field": "#EFECE4",
        "ceashyr-border": "rgba(31, 27, 22, 0.09)",
        "ceashyr-border-strong": "rgba(31, 27, 22, 0.18)",
        "ceashyr-ink": "#1F1B16",
        "ceashyr-secondary": "#575047",
        "ceashyr-muted": "#756D62",
        "ceashyr-orange": "#C84B24",
        "ceashyr-orange-hover": "#B03E1B",
        "ceashyr-peach": "#F9EAE4",
        "ceashyr-peach-ink": "#9A3412",
        "ceashyr-forest": "#3A4C3C",
        "ceashyr-forest-hover": "#314133",
        "ceashyr-forest-sub": "#C8D6C9",
        "ceashyr-green": "#1E6F49",
        "ceashyr-green-soft": "#EAF3ED",
        "ceashyr-amber-bg": "#FBF3E4",
        "ceashyr-amber-border": "rgba(133, 81, 20, 0.25)",
        "ceashyr-amber-ink": "#855114",
        "ceashyr-red": "#B92B27",
        "ceashyr-red-soft": "#FBECEB",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "Inter", "Segoe UI", "system-ui", "sans-serif"],
        mono: [
          "var(--font-mono)",
          "JetBrains Mono",
          "Cascadia Mono",
          "Consolas",
          "monospace",
        ],
      },
      boxShadow: {
        "ceashyr-card": "0 1px 2px rgba(31, 27, 22, 0.05)",
        "ceashyr-box": "0 2px 6px rgba(31, 27, 22, 0.08)",
        "ceashyr-float": "0 8px 24px rgba(31, 27, 22, 0.07)",
      },
      transitionTimingFunction: {
        ceashyr: "cubic-bezier(0.22, 1, 0.36, 1)",
      },
    },
  },
  plugins: [],
};

export default config;
