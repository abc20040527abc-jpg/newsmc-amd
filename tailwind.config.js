/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        terminal: {
          bg: "#05070a",
          panel: "#0b0f16",
          panel2: "#111827",
          line: "#1f2937",
          green: "#31f29b",
          cyan: "#38bdf8",
          violet: "#8b5cf6",
          red: "#fb7185"
        }
      },
      boxShadow: {
        glow: "0 0 30px rgba(49, 242, 155, 0.12)",
        violet: "0 0 28px rgba(139, 92, 246, 0.13)"
      }
    },
  },
  plugins: [],
};
