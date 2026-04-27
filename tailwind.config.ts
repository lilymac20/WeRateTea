import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        tea: {
          chai: "#a0522d",
          matcha: "#7ba05b",
          boba: "#c79284",
        },
      },
    },
  },
  plugins: [],
};

export default config;
