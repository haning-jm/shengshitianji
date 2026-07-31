import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import pkg from './package.json' with { type: 'json' };

export default defineConfig(() => ({
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@/types': path.resolve(__dirname, './src/types'),
      '@/lib/ziwei': path.resolve(__dirname, './src/core/ziwei'),
      '@/components': path.resolve(__dirname, './src/components'),
      '@ziwei': path.resolve(__dirname, './src/core/ziwei'),
      '@classics': path.resolve(__dirname, './src/core/classics'),
      '@seo': path.resolve(__dirname, './src/core/seo'),
      '@nihai': path.resolve(__dirname, './src/core/nihai'),
    },
  },
  clearScreen: false,
  build: {
    // 启动优化：按依赖包和路由拆分 chunk，减少首屏 JS 体积
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom', 'react-router-dom'],
          'vendor-motion': ['framer-motion'],
          'vendor-canvas': ['html2canvas'],
          'vendor-state': ['zustand'],
          'astro-core': ['iztro'],
          'lunar-core': ['lunar-javascript'],
        },
      },
    },
    // 启用 chunk 大小警告阈值
    chunkSizeWarningLimit: 600,
  },
  server: {
    port: 1420,
    strictPort: true,
    watch: {
      ignored: ['**/src-tauri/**', '**/target/**', 'chart-dump.json'],
    },
  },
}));
