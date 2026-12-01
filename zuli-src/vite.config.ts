import path from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Served at https://wills.im/zuli/. Vite builds into the local staging folder dist/ (not committed);
// `npm run build` then runs scripts/publish.mjs, which replaces ../zuli/ with dist/ but always keeps ../zuli/landing/.
// `vite build --mode aitest` builds the AI assistant test for https://wills.im/zuli/test/ into dist-test/ (npm run build:test).
export default defineConfig(({ mode }) => ({
  base: mode === 'aitest' ? '/zuli/test/' : '/zuli/',
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': path.resolve(import.meta.dirname, './src') } },
  build: { outDir: mode === 'aitest' ? 'dist-test' : 'dist', emptyOutDir: true },
}))
