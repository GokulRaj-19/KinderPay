/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Inter"', 'system-ui', 'sans-serif'],
        display: ['"DM Sans"', '"Inter"', 'system-ui', 'sans-serif'],
      },
      colors: {
        brand: {
          DEFAULT: '#0565FF',
          hover: '#0050D4',
          light: '#EFF6FF',
          soft: '#DBEAFE',
        },
        slate: {
          heading: '#0F172A',
          body: '#475569',
          dark: '#111827',
        },
      },
      borderRadius: {
        xl: '12px',
      },
    },
  },
  plugins: [],
}
