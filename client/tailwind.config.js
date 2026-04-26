/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "#0a0e1a",
        surface: "#0f1623",
        surfaceHover: "#111827",
        border: "#1e2d40",
        primary: "#00ff88",
        secondary: "#0ea5e9",
        danger: "#ef4444",
        warning: "#f59e0b",
        textPrimary: "#e2e8f0",
        textMuted: "#64748b",
      },
      fontFamily: {
        mono: ['"JetBrains Mono"', '"Fira Code"', 'monospace'],
        sans: ['Inter', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
