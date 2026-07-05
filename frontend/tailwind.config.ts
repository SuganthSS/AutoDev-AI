import type { Config } from 'tailwindcss'

const config = {
  darkMode: ['class'],
  content: [
    './pages/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './app/**/*.{ts,tsx}',
    './src/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        background: {
          primary: '#0A0A0F',
          secondary: '#0F0F1A',
          tertiary: '#141428',
        },
        accent: {
          primary: '#6C63FF',
          secondary: '#00D9FF',
          success: '#00FF9C',
          warning: '#FFB800',
          danger: '#FF4560',
        },
        text: {
          primary: '#E8E8F0',
          secondary: '#6E6E8A',
        },
        border: {
          DEFAULT: '#1E1E3A',
        },
      },
      fontFamily: {
        display: ['Space Grotesk', 'sans-serif'],
        sans: ['Inter', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      animation: {
        'pulse-glow': 'pulse-glow 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'dot-fade': 'dot-fade 4s ease-in-out infinite',
        flicker: 'flicker 0.15s infinite',
      },
      keyframes: {
        'pulse-glow': {
          '0%, 100%': { opacity: '1', boxShadow: '0 0 10px #6C63FF, 0 0 20px #6C63FF' },
          '50%': { opacity: '.5', boxShadow: '0 0 5px #6C63FF, 0 0 10px #6C63FF' },
        },
        'dot-fade': {
          '0%, 100%': { opacity: '0.1' },
          '50%': { opacity: '0.2' },
        },
        flicker: {
          '0%': { opacity: '1' },
          '50%': { opacity: '0.9' },
          '100%': { opacity: '1' },
        },
      },
    },
  },
  plugins: [],
} satisfies Config

export default config
