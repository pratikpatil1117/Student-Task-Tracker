/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        lavender: '#F5F3FA',
        powder: '#A9C8E2',
        peach: '#F9CBB2',
        slate: '#232936',
        muted: '#525D70',
      },
    },
  },
  plugins: [],
};
