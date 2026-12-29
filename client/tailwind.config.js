/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: '#190604',
        palace: '#310907',
        maroon: '#590D0D',
        crimson: '#7A1212',
        gold: {
          DEFAULT: '#DDAA43',
          bright: '#FFD978',
          dark: '#A67521',
          antique: '#B8862D',
        },
        bronze: '#8C4B20',
        ivory: '#F4E2B7',
        parchment: '#FFF0D0',
        square: {
          dark: '#8C421C',
          light: '#EBC17A',
        },
      },
      fontFamily: {
        royal: ['Cinzel', '"Cormorant Garamond"', 'Georgia', 'serif'],
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['Poppins', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        gold: '0 0 24px rgba(221, 170, 67, 0.28)',
        'gold-strong': '0 0 36px rgba(255, 217, 120, 0.42)',
        royal: '0 18px 50px rgba(0, 0, 0, 0.65), inset 0 1px 0 rgba(255, 217, 120, 0.25)',
      },
      backgroundImage: {
        'gold-gradient': 'linear-gradient(135deg, #FFD978 0%, #DDAA43 45%, #B87B22 100%)',
        'gold-button': 'linear-gradient(180deg, #F8D479 0%, #DDA33B 50%, #A96E18 100%)',
        'maroon-panel': 'linear-gradient(180deg, rgba(64,13,11,0.94) 0%, rgba(28,7,5,0.96) 100%)',
      },
    },
  },
  plugins: [],
};
