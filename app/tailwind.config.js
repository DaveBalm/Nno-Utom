/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Inter', 'sans-serif'],
      },
      colors: {
        utom: {
          orange: '#FF6B00',
          green: '#008751',
          white: '#FFFFFF',
          slate: '#1E293B'
        },
        brand: {
          50:  '#e8f8ff',
          100: '#d0f0fe',
          200: '#a8e3fd',
          300: '#63cffb',
          400: '#1db8f5',
          500: '#00a0e3',
          600: '#007fc0',
          700: '#00649b',
          800: '#055280',
          900: '#0a446b',
        },
        surface: {
          900: '#070b14',
          800: '#0c1120',
          700: '#111829',
          600: '#16203a',
          500: '#1e2d4d',
          400: '#263660',
        },
        accent: {
          green:  '#00e98a',
          teal:   '#00c9d4',
          amber:  '#ffb347',
          rose:   '#ff4d6d',
          purple: '#a855f7',
        },
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'glass': 'linear-gradient(135deg, rgba(255,255,255,0.06) 0%, rgba(255,255,255,0.02) 100%)',
      },
      boxShadow: {
        'glass': '0 8px 32px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.1)',
        'glass-lg': '0 20px 60px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.1)',
        'glow-brand': '0 0 30px rgba(0,160,227,0.3)',
        'glow-green': '0 0 20px rgba(0,233,138,0.25)',
      },
      animation: {
        'fade-in':    'fadeIn 0.3s ease-out',
        'slide-up':   'slideUp 0.35s cubic-bezier(0.16,1,0.3,1)',
        'slide-down': 'slideDown 0.3s cubic-bezier(0.16,1,0.3,1)',
        'pulse-slow': 'pulse 3s infinite',
        'shimmer':    'shimmer 2s infinite',
      },
      keyframes: {
        fadeIn:    { from: { opacity: 0 }, to: { opacity: 1 } },
        slideUp:   { from: { transform: 'translateY(20px)', opacity: 0 }, to: { transform: 'translateY(0)', opacity: 1 } },
        slideDown: { from: { transform: 'translateY(-10px)', opacity: 0 }, to: { transform: 'translateY(0)', opacity: 1 } },
        shimmer:   { '0%,100%': { opacity: 0.5 }, '50%': { opacity: 1 } },
      },
    },
  },
  plugins: [],
}
