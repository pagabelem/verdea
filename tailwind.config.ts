import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: { 50: "#f0fdf4", 100: "#dcfce7", 200: "#bbf7d0", 500: "#22c55e", 600: "#16a34a", 700: "#15803d", 800: "#166534", 900: "#14532d" },
        jeeam: { 50: "#fdf2f3", 100: "#fbe3e5", 500: "#c42a3b", 600: "#b02030", 700: "#8f1a28", 800: "#721520" },
        lagoon: { 50: "#effbfb", 100: "#d4f4f4", 300: "#7fdada", 400: "#4cc7c9", 500: "#33b2b5", 700: "#237f84" },
        ink: { 700: "#17372b", 800: "#10281f", 900: "#0a1a14" },
        cream: { 50: "#fffdf8", 100: "#fbf6ec", 200: "#f4ead7" },
      },
      fontFamily: {
        display: ['"Iowan Old Style"', '"Palatino Linotype"', "Palatino", "Georgia", "Cambria", "serif"],
      },
      keyframes: {
        float: { "0%,100%": { transform: "translateY(0) rotate(var(--r,0deg))" }, "50%": { transform: "translateY(-14px) rotate(calc(var(--r,0deg) + 1.5deg))" } },
        fadeUp: { "0%": { opacity: "0", transform: "translateY(24px)" }, "100%": { opacity: "1", transform: "translateY(0)" } },
        marquee: { "0%": { transform: "translateX(0)" }, "100%": { transform: "translateX(-50%)" } },
        blob: { "0%,100%": { transform: "translate(0,0) scale(1)" }, "50%": { transform: "translate(30px,-24px) scale(1.12)" } },
        pop: { "0%": { transform: "scale(.4)", opacity: "0" }, "70%": { transform: "scale(1.1)" }, "100%": { transform: "scale(1)", opacity: "1" } },
        shine: { "0%": { backgroundPosition: "200% 0" }, "100%": { backgroundPosition: "-200% 0" } },
      },
      animation: {
        float: "float 7s ease-in-out infinite",
        "float-slow": "float 10s ease-in-out infinite",
        "fade-up": "fadeUp .8s cubic-bezier(.2,.7,.2,1) both",
        marquee: "marquee 38s linear infinite",
        blob: "blob 14s ease-in-out infinite",
        pop: "pop .6s cubic-bezier(.2,.9,.3,1.2) both",
        shine: "shine 6s linear infinite",
      },
      boxShadow: {
        soft: "0 1px 2px rgba(16,40,31,.05), 0 8px 24px -8px rgba(16,40,31,.12)",
        glow: "0 10px 40px -10px rgba(176,32,48,.55)",
      },
    },
  },
  plugins: [],
};
export default config;
