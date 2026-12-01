/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      gridTemplateColumns: {
        'auto': 'repeat(auto-fill, minmax(220px, 1fr))'
      },
      colors: {
        'primary': '#0D5C54'
      }
    },
  },
  plugins: [],
}
