/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/app/**/*.{js,ts,jsx,tsx}",
    "./src/components/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      // Site grid: 2 cols (mobile) / 3 (md) / 4 (xl) / 5 (3xl), see globals.css
      screens: {
        "3xl": "1920px",
      },
      fontFamily: {
        sans: [
          "Helvetica Neue",
          "Helvetica",
          "Arial",
          "Lucida Grande",
          "sans-serif",
        ],
      },
      // Motion tokens (Emil Kowalski curves). ease-drawer for sheets/drawers,
      // ease-snappy for small UI (accordions, toasts, menus).
      transitionTimingFunction: {
        drawer: "cubic-bezier(0.32, 0.72, 0, 1)",
        snappy: "cubic-bezier(0.23, 1, 0.32, 1)",
      },
      // Design tokens
      spacing: {
        "touch-target": "44px", // WCAG minimum touch target
      },
      aspectRatio: {
        product: "4 / 5", // Standard product card ratio
      },
      gridTemplateColumns: {
        plp: "repeat(2, 1fr)", // Mobile PLP grid
        "plp-xl": "repeat(4, 1fr)", // Desktop PLP grid
      },
    },
  },
  plugins: [],
};
