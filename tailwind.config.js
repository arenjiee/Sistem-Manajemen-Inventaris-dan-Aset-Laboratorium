/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,jsx}',
    './components/**/*.{js,jsx}',
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          navy: '#1B365D',
          blue: '#005A9C',
          sky: '#60C1E5',
          ice: '#A0E0EF',
        },
      },
    },
  },
  plugins: [],
}
