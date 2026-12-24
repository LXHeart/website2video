import { defineConfig } from 'vite'
import { resolve } from 'node:path'
export default defineConfig({
  root: 'web', build: {
    outDir: '../dist/web', emptyOutDir: true,
    rollupOptions: { input: [resolve('web/index.html'), resolve('web/admin.html')] }
  }
})
