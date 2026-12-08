import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        ink: "#090b10",
        panel: "#11141c",
        muted: "#9298a8",
        lime: "#c8f169"
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"]
      },
      boxShadow: {
        glow: "0 0 42px rgba(200, 241, 105, .13)"
      }
    }
  },
  plugins: []
};

export default config;
