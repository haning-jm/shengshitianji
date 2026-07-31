import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { fileURLToPath } from 'node:url';
import pkg from './package.json' with { type: 'json' };

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// 三端共享同一份前端源码：apps/client/src
const clientRoot = path.resolve(__dirname, '../client');

export default defineConfig(() => ({
  root: clientRoot,
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(clientRoot, './src'),
    },
  },
  clearScreen: false,
  build: {
    outDir: path.resolve(__dirname, './dist'),
    // 启动优化：按依赖包拆分 chunk，减少首屏 JS 体积
    rollupOptions: {
      output: {
        manualChunks(id: string) {
          if (id.includes('framer-motion')) return 'vendor-motion';
          if (id.includes('html2canvas')) return 'vendor-canvas';
          if (id.includes('zustand')) return 'vendor-state';
          if (id.includes('lunar-javascript')) return 'lunar-core';
          if (id.includes('iztro')) return 'astro-core';
          if (id.includes('node_modules/react')) return 'vendor-react';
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
