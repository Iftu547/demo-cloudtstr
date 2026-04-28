/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{html,ts}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans:    ['"Inter"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        heading: ['"Space Grotesk"', 'ui-sans-serif', 'sans-serif'],
        mono:    ['"JetBrains Mono"', 'monospace'],
      },
      colors: {
        brand: {
          blue:       '#001cad',
          'blue-dark':'#001599',
          'blue-200': '#6eafeb',
          'blue-100': '#cad9e7',
          gold:       '#ffd028',
          'gold-200': '#ffe979',
          'gold-100': '#fff4bb',
        },
        primary: {
          DEFAULT: '#001cad',
          light:   '#cad9e7',
          dark:    '#001599',
        },
      },
    },
  },
  plugins: [],
};
