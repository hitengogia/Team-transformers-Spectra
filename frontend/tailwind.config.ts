import type { Config } from "tailwindcss";

// Tokens sourced from docs/DESIGN.md — extend there first, then here.
const config: Config = {
  darkMode: ["class"],
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: {
          base: "#0A0D12",
          panel: "#12161F",
          raised: "#181D28",
        },
        border: {
          hairline: "#242A38",
        },
        text: {
          primary: "#E8EAED",
          secondary: "#8A94A6",
          tertiary: "#565F70",
        },
        spectrum: {
          cold: "#4FD1E8",
          mid: "#A78BFA",
          hot: "#F5A623",
        },
        signal: {
          real: "#3DDC84",
          fake: "#F5484B",
        },
      },
      fontFamily: {
        display: ["var(--font-space-grotesk)", "sans-serif"],
        body: ["var(--font-inter)", "sans-serif"],
        mono: ["var(--font-plex-mono)", "monospace"],
      },
      backgroundImage: {
        "spectrum-gradient":
          "linear-gradient(90deg, #4FD1E8 0%, #A78BFA 50%, #F5A623 100%)",
      },
      clipPath: {
        "tag-corner": "polygon(0 0, 100% 0, 100% 100%, 8px 100%, 0 calc(100% - 8px))",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};

export default config;
