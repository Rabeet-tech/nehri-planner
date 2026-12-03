import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./i18n/**/*.{js,ts,jsx,tsx,json}",
  ],
  theme: {
    extend: {
      colors: {
        field: "#FBF7EE",
        ink: "#1F2421",
        "ink-muted": "#4A524D",
        water: "#0B6E99",
        "water-fill": "#E0F2FE",
        wheat: "#C8A13A",
        skip: "#1565C0",
        "skip-fill": "#E3F0FB",
        "skip-ink": "#0D47A1",
        run: "#B45309",
        "run-fill": "#FDF0DC",
        "run-ink": "#78350F",
        turn: "#0F766E",
        "turn-fill": "#DDF3EF",
        "turn-ink": "#0B4F4A",
        alert: "#B91C1C",
        "alert-fill": "#FDE7E7",
        "alert-ink": "#7F1D1D",
        surface: "#FBF7EE",
        "surface-low": "#F4EFE2",
        "surface-card": "#ECE5D4",
        outline: "#8C8577",
        "outline-variant": "#E2DAC8",
      },
      fontFamily: {
        urdu: ["var(--font-urdu)", "var(--font-sans)", "serif"],
        sans: ["var(--font-sans)", "sans-serif"],
        num: ["var(--font-sans)", "sans-serif"],
      },
      borderRadius: {
        card: "20px",
      },
      transitionDuration: {
        "state-change": "150ms",
        "tank-level": "600ms",
      },
    },
  },
  plugins: [],
};

export default config;
