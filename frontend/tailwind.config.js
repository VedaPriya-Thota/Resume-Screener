/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        paper: "#F3F4EF",
        ink: "#1B1F2A",
        line: "#DAD8CD",
        navy: {
          DEFAULT: "#243559",
          dark: "#182238",
        },
        signal: {
          strong: "#2F8F5B",
          mid: "#D99A2B",
          weak: "#C4453A",
        },
      },
      fontFamily: {
        display: ["'Space Grotesk'", "sans-serif"],
        body: ["'Inter'", "sans-serif"],
        mono: ["'IBM Plex Mono'", "monospace"],
      },
    },
  },
  plugins: [],
}
