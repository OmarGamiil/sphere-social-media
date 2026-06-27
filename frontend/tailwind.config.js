/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: {
          light: '#818cf8', // Indigo 400
          DEFAULT: '#4f46e5', // Indigo 600
          dark: '#3730a3', // Indigo 800
        },
        darkBg: {
          DEFAULT: '#0b0f19', // Premium deep dark
          card: '#161d30', // Sleek card background
          border: '#242f4c', // Sleek borders
          text: '#f3f4f6', // Light text
          textMuted: '#9ca3af', // Gray text
        }
      },
      fontFamily: {
        sans: ['Outfit', 'Inter', 'system-ui', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
