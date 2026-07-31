/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        zw: {
          bg: {
            primary: 'var(--zw-bg-primary)',
            secondary: 'var(--zw-bg-secondary)',
            tertiary: 'var(--zw-bg-tertiary)',
            elevated: 'var(--zw-bg-elevated)',
            overlay: 'var(--zw-bg-overlay)',
          },
          text: {
            primary: 'var(--zw-text-primary)',
            secondary: 'var(--zw-text-secondary)',
            tertiary: 'var(--zw-text-tertiary)',
            inverse: 'var(--zw-text-inverse)',
          },
          border: {
            DEFAULT: 'var(--zw-border)',
            subtle: 'var(--zw-border-subtle)',
            focus: 'var(--zw-border-focus)',
          },
          accent: {
            DEFAULT: 'var(--zw-accent)',
            hover: 'var(--zw-accent-hover)',
            active: 'var(--zw-accent-active)',
            text: 'var(--zw-accent-text)',
            subtle: 'var(--zw-accent-subtle)',
          },
          danger: 'var(--zw-danger)',
          success: 'var(--zw-success)',
          warning: 'var(--zw-warning)',
          info: 'var(--zw-info)',
          gold: 'var(--zw-gold)',
          ring: 'var(--zw-ring)',
          shadow: {
            DEFAULT: 'var(--zw-shadow)',
            lg: 'var(--zw-shadow-lg)',
          },
        },
      },
      boxShadow: {
        zw: '0 1px 3px var(--zw-shadow)',
        'zw-md': '0 4px 6px var(--zw-shadow)',
        'zw-lg': '0 10px 15px var(--zw-shadow-lg)',
      },
      ringColor: {
        zw: 'var(--zw-ring)',
      },
      fontSize: {
        'zw-micro': ['0.5625rem', { lineHeight: '0.75rem' }],
        'zw-caption': ['0.625rem', { lineHeight: '0.875rem' }],
        'zw-meta': ['0.6875rem', { lineHeight: '1rem' }],
        'zw-body': ['0.75rem', { lineHeight: '1.125rem' }],
        'zw-body-lg': ['0.8125rem', { lineHeight: '1.25rem' }],
        'zw-title': ['0.875rem', { lineHeight: '1.25rem' }],
        'zw-heading': ['1rem', { lineHeight: '1.5rem' }],
        'zw-display': ['1.125rem', { lineHeight: '1.625rem' }],
      },
    },
  },
  plugins: [],
}
