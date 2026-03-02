/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#14213d',
        ember: '#fca311',
        mist: '#e5e5e5',
      },
      boxShadow: {
        panel: '0 10px 30px rgba(20, 33, 61, 0.1)',
      },
    },
  },
  plugins: [],
};
