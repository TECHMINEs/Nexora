import type { Config } from 'tailwindcss'
import animate from 'tailwindcss-animate'

const config: Config = {
  darkMode: ['class'],
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    borderRadius: {
      none: '0px',
      sm: '0px',
      DEFAULT: '0px',
      md: '0px',
      lg: '0px',
      xl: '0px',
      '2xl': '0px',
      '3xl': '0px',
      full: '0px',
    },
    extend: {
      colors: {
        // Every colour is a token with a light and a dark value, set in app/globals.css.
        // `white` is the ink and `black` the surface behind it, so both swap with the theme.
        white: 'rgb(var(--k-fg) / <alpha-value>)', black: 'rgb(var(--k-bg) / <alpha-value>)',
        panel: { DEFAULT: 'rgb(var(--k-panel) / <alpha-value>)', 2: 'rgb(var(--k-panel2) / <alpha-value>)' },
        stroke: 'rgb(var(--k-stroke) / <alpha-value>)', dim: 'rgb(var(--k-dim) / <alpha-value>)', body: 'rgb(var(--k-body) / <alpha-value>)',
        neutral: { 200: 'rgb(var(--k-body) / <alpha-value>)', 300: 'rgb(var(--k-body) / <alpha-value>)', 400: 'rgb(var(--k-dim) / <alpha-value>)' },
        red: { 100: 'rgb(var(--k-red-ink) / <alpha-value>)', 400: 'rgb(var(--k-red-ink) / <alpha-value>)', 500: 'rgb(var(--k-red) / <alpha-value>)', 600: 'rgb(var(--k-red) / <alpha-value>)', 950: 'rgb(var(--k-red-tint) / <alpha-value>)' },
        green: { 400: 'rgb(var(--k-ok-ink) / <alpha-value>)', 500: 'rgb(var(--k-ok-ink) / <alpha-value>)', 600: 'rgb(var(--k-ok-ink) / <alpha-value>)', 950: 'rgb(var(--k-ok-tint) / <alpha-value>)' },
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
          500: '#A9A9A9',
          700: '#C2410C',
        },
        popover: {
          DEFAULT: 'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))',
        },
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
        brand: { 50: 'rgb(var(--k-b50) / <alpha-value>)', 100: 'rgb(var(--k-b100) / <alpha-value>)', 200: 'rgb(var(--k-b200) / <alpha-value>)', 300: 'rgb(var(--k-b300) / <alpha-value>)', 400: 'rgb(var(--k-red) / <alpha-value>)', 500: 'rgb(var(--k-red) / <alpha-value>)', 700: 'rgb(var(--k-b700) / <alpha-value>)', 900: 'rgb(var(--k-b900) / <alpha-value>)' },
        canvas: 'rgb(var(--k-canvas) / <alpha-value>)', ink: 'rgb(var(--k-fg) / <alpha-value>)', line: 'rgb(var(--k-line) / <alpha-value>)',
        band: { high: 'rgb(var(--k-red) / <alpha-value>)', medium: 'rgb(var(--k-dim) / <alpha-value>)', low: 'rgb(var(--k-ok) / <alpha-value>)', unknown: 'rgb(var(--k-dim) / <alpha-value>)' },
        conf: { strong: 'rgb(var(--k-ok) / <alpha-value>)', fair: 'rgb(var(--k-dim) / <alpha-value>)', weak: 'rgb(var(--k-red) / <alpha-value>)' },
        gap: { protected: 'rgb(var(--k-cover) / <alpha-value>)', exposed: 'rgb(var(--k-red) / <alpha-value>)' },
      },
      fontFamily: {
        display: ['var(--font-chakra)', '"Chakra Petch"', '"Arial Narrow"', 'sans-serif'],
        sans: ['var(--font-plex)', '"IBM Plex Sans"', 'system-ui', 'sans-serif'],
        mono: ['var(--font-jetbrains)', '"JetBrains Mono"', 'ui-monospace', 'Menlo', 'monospace'],
      },
    },
  },
  plugins: [animate],
}
export default config
