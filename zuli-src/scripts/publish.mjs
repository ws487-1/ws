// Copies the Vite build (dist/) into ../zuli/, the folder GitHub Pages serves at /zuli/.
// Everything in ../zuli/ is replaced EXCEPT the entries in KEEP (the landing page lives in ../zuli/landing/, the AI
// assistant test in ../zuli/test/, built separately by `npm run build:test`).
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs'
import path from 'node:path'

const here = path.dirname(new URL(import.meta.url).pathname)
const dist = path.resolve(here, '../dist')
const out = path.resolve(here, '../../zuli')
const KEEP = new Set(['landing', 'test'])

if (!existsSync(path.join(dist, 'index.html'))) { console.error('publish: dist/index.html missing, run vite build first'); process.exit(1) }
mkdirSync(out, { recursive: true })
for (const name of readdirSync(out)) if (!KEEP.has(name)) rmSync(path.join(out, name), { recursive: true, force: true })
for (const name of readdirSync(dist)) {
  if (KEEP.has(name)) { console.error(`publish: dist/${name} would overwrite a kept folder, skipped`); continue }
  cpSync(path.join(dist, name), path.join(out, name), { recursive: true })
}
console.log(`publish: dist/ -> ${out} (kept: ${[...KEEP].join(', ')})`)
