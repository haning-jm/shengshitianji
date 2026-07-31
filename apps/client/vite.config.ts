import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import obfuscator from 'rollup-plugin-obfuscator'
import path from 'path'
import pkg from './package.json' with { type: 'json' }

// 后端 API 路径前缀列表，用于开发环境代理
const API_PREFIXES = [
  '/auth',
  '/quota',
  '/redeem',
  '/interpret',
  '/config',
  '/admin',
  '/payment',
  '/version',
  '/health',
  '/static',
  '/downloads',
]

export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  plugins: [
    react(),
    obfuscator({
      options: {
        compact: true,
        controlFlowFlattening: true,
        controlFlowFlatteningThreshold: 0.75,
        deadCodeInjection: true,
        deadCodeInjectionThreshold: 0.4,
        stringArray: true,
        stringArrayEncoding: ['base64'],
        stringArrayThreshold: 0.5,
      },
    }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    host: true,
    // 开发环境代理：前端运行在 5173，后端默认运行在 8000。
    // 通过 VITE_DEV_BACKEND 环境变量覆盖后端地址，避免 CORS。
    proxy: Object.fromEntries(
      API_PREFIXES.map((prefix) => [
        prefix,
        {
          target: process.env.VITE_DEV_BACKEND || 'http://localhost:8000',
          changeOrigin: true,
        },
      ]),
    ),
  },
  build: {
    target: 'es2023',
    sourcemap: false,
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      output: {
        manualChunks(id: string) {
          if (id.includes('lunar-javascript')) return 'lunar';
          if (id.includes('iztro')) return 'iztro';
        },
      },
    },
  },
})
