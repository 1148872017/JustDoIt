import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import pkg from './package.json'

export default defineConfig({
  // 版本号单一来源：package.json
  base: './',
  plugins: [react()],
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  server: { port: 5178 },
  build: { outDir: 'dist', assetsInlineLimit: 0 },
})
