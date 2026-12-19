/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: {
          950: '#000000',
          900: '#0a0a0b',
          850: '#0f0f11',
          800: '#151518',
          750: '#1b1b1f',
          700: '#242429',
          600: '#303037',
          500: '#5b5b66',
          400: '#8b8b97',
          300: '#b6b6c0',
          200: '#d6d6dc',
          100: '#efeff2',
        },
        paper: '#ecebe6',
        steel: { DEFAULT: '#7d8fa8', dark: '#4d5a70' },
        xp: { DEFAULT: '#f59a2b', soft: '#f7c37c' },
        go: '#4ade80',
        sky: { DEFAULT: '#3b82f6', glow: '#60a5fa' },
        bad: '#f04848',
        violet: '#a78bfa',
        rose: '#f08cab',
      },
      fontFamily: {
        sans: ['-apple-system', 'BlinkMacSystemFont', '"SF Pro Display"', '"SF Pro Text"', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['ui-monospace', '"SF Mono"', 'SFMono-Regular', 'Menlo', 'Consolas', 'monospace'],
      },
      borderRadius: { card: '22px', widget: '28px' },
      boxShadow: {
        card: 'inset 0 1px 0 rgba(255,255,255,0.045), 0 10px 30px -12px rgba(0,0,0,0.8)',
        glow: '0 0 24px rgba(59,130,246,0.45)',
        xpglow: '0 0 18px rgba(245,154,43,0.35)',
      },
      keyframes: {
        pop: { '0%': { transform: 'scale(.85)', opacity: 0 }, '60%': { transform: 'scale(1.04)', opacity: 1 }, '100%': { transform: 'scale(1)' } },
        shake: { '0%,100%': { transform: 'translateX(0)' }, '20%,60%': { transform: 'translateX(-6px)' }, '40%,80%': { transform: 'translateX(6px)' } },
        rise: { '0%': { transform: 'translateY(12px)', opacity: 0 }, '100%': { transform: 'translateY(0)', opacity: 1 } },
        slideup: { '0%': { transform: 'translateY(100%)' }, '100%': { transform: 'translateY(0)' } },
      },
      animation: {
        pop: 'pop .35s cubic-bezier(.2,.9,.3,1.2)',
        shake: 'shake .4s ease',
        rise: 'rise .4s cubic-bezier(.2,.8,.2,1) both',
        slideup: 'slideup .28s cubic-bezier(.2,.8,.2,1)',
      },
    },
  },
  plugins: [],
};
