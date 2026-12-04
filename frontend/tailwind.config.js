/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ["class", '[data-theme="dark"]'],
  content: ["./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#111111",
        paper: "#FFFFFF",
        fog: "#F7F8FA",
        line: "#D4D4D8",
        mid: "#6B7280",
        pop: "#FFD23F",
        sky: "#2F80ED",
        electric: "#3B82F6",
        coral: "#FF5A4F",
        mint: "#2FBF71",
      },
      fontFamily: {
        display: ['"Arial Black"', '"Segoe UI Black"', "Arial", "sans-serif"],
        sans: ["Inter", '"Segoe UI"', "Arial", "system-ui", "sans-serif"],
        mono: ['"JetBrains Mono"', "Consolas", "monospace"],
      },
      boxShadow: {
        "hard-sm": "2px 2px 0 0 #111111",
        hard: "4px 4px 0 0 #111111",
        "hard-lg": "6px 6px 0 0 #111111",
        "blue-sm": "2px 2px 0 0 #2F80ED",
        blue: "4px 4px 0 0 #2F80ED",
      },
      spacing: { nav: "64px" },
    },
  },
  plugins: [],
};
