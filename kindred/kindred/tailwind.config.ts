import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        periwinkle: { 50: "#F5F6FF", 100: "#EBEDFE", 200: "#D8DCFB", 300: "#BCC3F6", 400: "#9AA4EE" },
        royal: { DEFAULT: "#2142E0", dark: "#1A34B5" },
        ink: "#17183B",
      },
      fontFamily: {
        serif: ["var(--font-serif)", "Georgia", "serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
      boxShadow: { card: "0 1px 2px rgba(23,24,59,.04), 0 12px 32px -12px rgba(33,66,224,.18)" },
    },
  },
  plugins: [],
};
export default config;
