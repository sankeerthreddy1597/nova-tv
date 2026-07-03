/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        base: "#05050A",
        surface: "#111117",
        accent: "#5AC8FA",
        textSecondary: "#A0A0AC",
      },
    },
  },
  plugins: [],
};
