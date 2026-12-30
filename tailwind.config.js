/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    fontFamily: {
      heading: '-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif',
      body: '-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif',
      sans: '-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif',
      mono: 'ui-monospace,SFMono-Regular,Menlo,monospace',
    },
    letterSpacing: {
      tighter: '-0.05em',
      tight: '-0.025em',
      normal: '0.1px',
      wide: '0.025em',
      wider: '0.05em',
      widest: '0.1em',
    },
    ringWidth: {
      1: '1px',
    },
    extend: {
      // The values live in src/app/globals.css.
      colors: Object.fromEntries(
        Object.entries({
          ink: 'bg',
          surface: 'panel',
          line: 'line',
          secondary: 'secondary',
          muted: 'muted',
          accent: 'violet',
          cyan: 'cyan',
          atmosphere: 'atmosphere',
        }).map(([name, value]) => [name, `rgb(var(--${value}) / <alpha-value>)`]),
      ),
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'gradient-conic': 'conic-gradient(from 180deg at 50% 50%, var(--tw-gradient-stops))',
      },
    },
  },
  plugins: [require('@tailwindcss/forms')],
};
