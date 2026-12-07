/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        obsidian: "#070b13",
        navy: "#0d1421",
        panel: "#111b2b",
        cyanpulse: "#54e2df",
        cobalt: "#4b8cff",
      },
      fontFamily: {
        sans: ["Manrope", "Inter", "sans-serif"],
        mono: ["DM Mono", "monospace"],
      },
      boxShadow: {
        glow: "0 0 32px rgba(84,226,223,.12)",
        panel: "0 18px 48px rgba(0,0,0,.24)",
      },
    },
  },
  plugins: [],
};