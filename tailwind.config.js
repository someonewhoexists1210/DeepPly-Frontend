/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        night: {
          950: '#060b14',
          900: '#0b1324',
          800: '#111b2f',
          700: '#1a2741',
        },
        ocean: {
          500: '#2ea4ff',
          400: '#4ab4ff',
          300: '#7ac8ff',
        },
      },
      boxShadow: {
        deep: '0 30px 80px rgba(5, 15, 36, 0.55)',
      },
      backgroundImage: {
        'grid-fade':
          'radial-gradient(circle at 20% 10%, rgba(46, 164, 255, 0.18), transparent 36%), radial-gradient(circle at 80% 20%, rgba(27, 94, 201, 0.2), transparent 34%), linear-gradient(160deg, #060b14 0%, #0b1324 45%, #111b2f 100%)',
      },
      fontFamily: {
        sans: ['"Space Grotesk"', '"Manrope"', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
