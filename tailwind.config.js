/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Legacy akwa-* palette (Review page)
        akwa: {
          orange: '#FF7A00',
          green:  '#228B22',
          white:  '#FFFFFF',
          light:  '#FFF6ED',
        },
        // New utom-* palette (UtomBot components)
        utom: {
          orange: '#FF7A00',
          green:  '#16a34a',
          slate:  '#1e293b',
          amber:  '#f59e0b',
          light:  '#FFF6ED',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
