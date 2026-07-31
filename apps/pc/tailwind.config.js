/** @type {import('tailwindcss').Config} */
// PC 端 vite root 指向 ../client（三端共享源码），tailwind 从 cwd 解析 content，
// 因此这里扫描的是共享源码目录，而不是本目录（apps/pc/src 已废弃）
export default {
  content: ['../client/index.html', '../client/src/**/*.{js,ts,jsx,tsx}'],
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
        'zw-micro': ['9px', { lineHeight: '12px' }],
        'zw-caption': ['10px', { lineHeight: '14px' }],
        'zw-meta': ['11px', { lineHeight: '16px' }],
        'zw-body': ['12px', { lineHeight: '18px' }],
        'zw-body-lg': ['13px', { lineHeight: '20px' }],
        'zw-title': ['14px', { lineHeight: '20px' }],
        'zw-heading': ['16px', { lineHeight: '24px' }],
        'zw-display': ['18px', { lineHeight: '26px' }],
      },
    },
  },
  plugins: [],
};