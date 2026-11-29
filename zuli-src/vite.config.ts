import path from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Served at https://wills.im/zuli/. Vite builds into the local staging folder dist/ (not committed);
// `npm run build` then runs scripts/publish.mjs, which replaces ../zuli/ with dist/ but always keeps ../zuli/landing/.
export default defineConfig({
  base: '/zuli/',
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': path.resolve(import.meta.dirname, './src') } },
  build: { outDir: 'dist', emptyOutDir: true },
})
