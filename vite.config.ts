import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  // GitHub Pages project site: https://sgad66.github.io/tree-practice/
  base: '/tree-practice/',
  plugins: [react()],
  // Pre-bundle the judge worker's dependency before the first run in development.
  optimizeDeps: { include: ['@bjorn3/browser_wasi_shim'] },
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
  },
  preview: {
    host: '127.0.0.1',
    port: 4173,
    strictPort: true,
  },
  build: {
    target: 'esnext',
    chunkSizeWarningLimit: 1200,
  },
})
