import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'
import pkg from './package.json' with { type: 'json' }

// 后端 API 路径前缀列表，用于开发环境代理
const API_PREFIXES = [
  '/auth',
  '/quota',
  '/interpret',
  '/config',
  '/admin',
  '/payment',
  '/version',
  '/health',
  '/static',
  '/downloads',
  '/online-users',
]

export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  plugins: [
    react(),
    // 注意：rollup-plugin-obfuscator（javascript-obfuscator）与 vite 8 / rolldown 不兼容。
    //   - transform 模式：混淆源码模块破坏 ESM 静态分析，react-dom 被误判为 CJS external，
    //     浏览器端 require 失败 → 黑屏（react-dom-client / scheduler require 崩溃）。
    //   - renderChunk 模式（global: true）：混淆整包破坏 React hooks 调度器初始化 → useRef null 崩溃。
    // 如需启用混淆，需将 vite 降级到 5.x（rollup 内核，与 obfuscator 兼容）。
    // 开源仓库代码本身公开，此处禁用混淆以保证三端可用。
    // obfuscator({
    //   options: {
    //     compact: true,
    //     controlFlowFlattening: true,
    //     controlFlowFlatteningThreshold: 0.75,
    //     deadCodeInjection: true,
    //     deadCodeInjectionThreshold: 0.4,
    //     stringArray: true,
    //     stringArrayEncoding: ['base64'],
    //     stringArrayThreshold: 0.5,
    //   },
    // }),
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
