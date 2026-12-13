import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        ink: {
          950: "#05080a",
          900: "#0a1210",
          800: "#0f1a17",
          700: "#16251f",
        },
        felt: {
          950: "#03140d",
          900: "#062a1b",
          800: "#0a3d27",
          700: "#0f5234",
          600: "#167044",
          500: "#1f8f57",
        },
        gold: {
          200: "#f7e7b4",
          300: "#f0d58a",
          400: "#e8c065",
          500: "#d4af37",
          600: "#b38f22",
          700: "#8a6c14",
        },
        win: { 400: "#34d399", 500: "#10b981" },
        loss: { 400: "#fb7185", 500: "#f43f5e" },
      },
      fontFamily: {
        sans: ["var(--font-geist-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-geist-mono)", "ui-monospace", "monospace"],
      },
      boxShadow: {
        glow: "0 0 24px -4px rgba(232,192,101,0.45)",
        "glow-win": "0 0 24px -4px rgba(52,211,153,0.5)",
        "glow-loss": "0 0 24px -4px rgba(251,113,133,0.5)",
        card: "0 10px 40px -12px rgba(0,0,0,0.8), inset 0 1px 0 rgba(255,255,255,0.04)",
      },
      keyframes: {
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        float: {
          "0%,100%": { transform: "translateY(0) rotate(0deg)" },
          "50%": { transform: "translateY(-14px) rotate(8deg)" },
        },
        "glow-pulse": {
          "0%,100%": { boxShadow: "0 0 0 0 rgba(232,192,101,0.55)" },
          "50%": { boxShadow: "0 0 0 14px rgba(232,192,101,0)" },
        },
        "spin-slow": { to: { transform: "rotate(360deg)" } },
        "gradient-pan": {
          "0%,100%": { backgroundPosition: "0% 50%" },
          "50%": { backgroundPosition: "100% 50%" },
        },
        dash: { to: { strokeDashoffset: "-24" } },
      },
      animation: {
        shimmer: "shimmer 3s linear infinite",
        float: "float 6s ease-in-out infinite",
        "glow-pulse": "glow-pulse 2.2s ease-out infinite",
        "spin-slow": "spin-slow 14s linear infinite",
        "gradient-pan": "gradient-pan 8s ease infinite",
        dash: "dash 0.9s linear infinite",
      },
    },
  },
  plugins: [],
};
export default config;
