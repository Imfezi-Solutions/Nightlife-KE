import type { Config } from 'tailwindcss'

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        ink: '#07050d',
        panel: '#120d1c',
        neon: '#ff2aa6',
        violet: '#9b5cff',
        lime: {
          200: '#ff8bd0',
          300: '#ff2aa6',
          400: '#ed168f',
          500: '#c90075',
        },
      },
      boxShadow: {
        glow: '0 0 42px rgba(255,42,166,.18)',
        'purple-glow': '0 0 42px rgba(139,53,255,.18)',
      },
    },
  },
  plugins: [],
}

export default config
