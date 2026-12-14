import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Static build goes to ../mirror (served at https://wills.im/mirror/). Relative base so it works under /mirror/.
export default defineConfig({
  plugins: [react()],
  base: './',
  build: { outDir: '../mirror', emptyOutDir: true, assetsInlineLimit: 0 },
})
