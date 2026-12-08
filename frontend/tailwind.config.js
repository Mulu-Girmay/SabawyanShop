/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        indigo: {
          primary: "#1F2F5C",
          mid: "#3B5B92",
          light: "#E3E9F4",
        },
        cotton: {
          bg: "#F6F1E7",
          warm: "#EDE5D4",
          border: "#DDD6C5",
        },
        ink: {
          DEFAULT: "#1C2230",
          secondary: "#4A4F5B",
        },
        badge: {
          buyBg: "#E3E9F4",
          buyText: "#1F2F5C",
          rentBg: "#D6ECEE",
          rentText: "#134B52",
          rentAccent: "#1F6F78",
          customBg: "#F3E4C2",
          customText: "#5E3C08",
          customAccent: "#8A5A12",
        },
        status: {
          success: "#2F7D6D",
          warning: "#8A5A12",
          danger: "#B3433F",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "sans-serif"],
        serif: ["Fraunces", "Georgia", "serif"],
        heading: ["Fraunces", "Georgia", "serif"],
      },
      borderRadius: {
        control: "8px",
        card: "12px",
      },
    },
  },
  plugins: [],
};
