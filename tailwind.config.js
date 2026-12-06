/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./overlay.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        obsidian: {
          950: '#07080B',
          900: '#0B0D13',
          850: '#10131B',
          800: '#161A24',
          700: '#232938',
          600: '#343D52',
        },
        emerald: {
          500: '#10B981',
          400: '#34D399',
        },
        amber: {
          500: '#F59E0B',
          400: '#FBBF24',
        }
      },
      fontFamily: {
        sans: ['"Inter"', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'Roboto', 'sans-serif'],
        mono: ['"JetBrains Mono"', '"Fira Code"', 'monospace'],
      },
      animation: {
        'pulse-subtle': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'glow-pulse': 'glow 2s ease-in-out infinite alternate',
        'fade-in': 'fadeIn 220ms cubic-bezier(0.16, 1, 0.3, 1) both',
        'dock-enter': 'dockEnter 240ms cubic-bezier(0.16, 1, 0.3, 1) both',
        'dock-exit': 'dockExit 150ms cubic-bezier(0.4, 0, 1, 1) both',
        'tooltip-enter': 'tooltipEnter 200ms cubic-bezier(0.16, 1, 0.3, 1) both',
        'resting-enter': 'restingEnter 200ms cubic-bezier(0.16, 1, 0.3, 1) both',
      },
      keyframes: {
        glow: {
          '0%': { boxShadow: '0 0 15px rgba(16, 185, 129, 0.2)' },
          '100%': { boxShadow: '0 0 30px rgba(16, 185, 129, 0.5)' },
        },
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(4px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        dockEnter: {
          '0%': { opacity: '0', transform: 'translateY(7px) scale(0.96)' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        dockExit: {
          '0%': { opacity: '1', transform: 'translateY(0) scale(1)' },
          '100%': { opacity: '0', transform: 'translateY(5px) scale(0.96)' },
        },
        tooltipEnter: {
          '0%': { opacity: '0', transform: 'translateY(4px) scale(0.97)' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        restingEnter: {
          '0%': { opacity: '0', transform: 'scale(0.92)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
      }
    },
  },
  plugins: [],
}
