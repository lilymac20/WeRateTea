import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-nunito)", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      colors: {
        tea: {
          chai: "#e8c4a0",
          matcha: "#b8d4a8",
          boba: "#f4b8c8",
        },
      },
    },
  },
  plugins: [],
};

export default config;
