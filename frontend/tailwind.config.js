/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        paper: { DEFAULT: "#FBF6EC", card: "#FFFDF8", line: "#E6D8C3", deep: "#E2D6C3" },
        ink: { DEFAULT: "#3A220E", soft: "#6B5444", faint: "#9C8774" },
        gold: "#DAAA64",
      },
      fontFamily: {
        sans: ["Nunito", "ui-sans-serif", "system-ui", "sans-serif"],
        darumadrop: ["Darumadrop One", "sans-serif"],
        slackey: ["Slackey", "sans-serif"],// Add the font here
      },
    },
  },
  plugins: [],
};
