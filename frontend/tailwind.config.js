/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#05080F',
          900: '#121A2E',
          800: '#1A2540',
          700: '#253352',
          600: '#334166',
        },
        gold: {
          DEFAULT: '#C9A227',
          50:  '#FDF8EC',
          100: '#FAF0C8',
          200: '#F3DC8A',
          400: '#D4AD3A',
          500: '#C9A227',
          600: '#A8871F',
          700: '#866D18',
        },
      },
      fontFamily: {
        sans:    ['Inter', 'Cairo', 'system-ui', 'sans-serif'],
        display: ['"Space Grotesk"', 'Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
