// Copies the AI assistant test build (dist-test/) into ../zuli/test/, the folder GitHub Pages serves at /zuli/test/.
// Only ../zuli/test/ is replaced; the main app in ../zuli/ and ../zuli/landing/ are never touched.
import { cpSync, existsSync, rmSync } from 'node:fs'
import path from 'node:path'

const here = path.dirname(new URL(import.meta.url).pathname)
const dist = path.resolve(here, '../dist-test')
const out = path.resolve(here, '../../zuli/test')
if (!existsSync(path.join(dist, 'index.html'))) { console.error('publish-test: dist-test/index.html missing, run vite build --mode aitest first'); process.exit(1) }
rmSync(out, { recursive: true, force: true })
cpSync(dist, out, { recursive: true })
console.log(`publish-test: dist-test/ -> ${out}`)
