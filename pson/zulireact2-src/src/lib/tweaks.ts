// @ts-nocheck
/* Fixed design settings (consultation 3, 21 Nov 2026: the experimental panel is gone).
   T is every choice Will made across rounds 1–3 and consultation 2, with his last panel values baked in:
   boardChart step, fRow zebra, fRows 8, map label/inline/house numbers/flat/zoom 17/pitch 60/fly-in/pin/terrain,
   flagEdge shadow, flagLabel flag, toastDur 3, repOpen tab, repFormer on. Nothing here is user-adjustable any more;
   the only real preference is light/dark/system on Settings → Appearance ('zulireact2.mode').
   Values that are strings still land on <html> as data-t-* so the CSS that keys off them keeps working. */
import { useEffect, useState } from 'react'
const MODE = 'zulireact2.mode'
export const T = Object.freeze({
  /* look (rounds 1–3) */
  base: 'slate', primary: '#245091', radius: 0.375,
  layout: 'sidebar', sidebarVariant: 'inset', collapsible: 'offcanvas', nav: 'ghost', sidebarWidth: 13.5, startCollapsed: false,
  density: 'compact', fs: 95, font: 'geist', width: 'full',
  stat: 'default', shadow: 'soft', border: 'on', cardbg: 'plain', stripe: 'off',
  initials: 'primary', chart: 'grouped', breadcrumbs: 'on', kbd: 'off',
  status: 'bold', btn: 'solid', chartPal: 'theme',
  navActive: 'stock', sbLabels: 'on', sbSeps: 'on', sticky: 'on', homeSearch: 'hero',
  headSize: 'default', headWeight: 'semibold', tracking: 'tighter',
  cardHead: 'plain', statIcon: 'on', statSize: 'default', rows: 'default', rowHover: 'on', barRadius: 2, avatar: 'circle',
  links: 'always', focus: 'stock', scrollbar: 'stock',
  /* company page */
  pscCols: '2', boardN: '8', offView: 'timeline', tlSort: 'current', tlColour: 'status', tlLabels: 'on', bigRange: '10y',
  /* filings */
  fRow: 'zebra', fHover: 'both', fType: 'shown', fRows: '8',
  /* map: Zuli blue, inline under the overview */
  mapTint: 'accent', mapStreets: 'on', mapPoi: 'off', mapHouse: 'on', mapZoom: 17, mapPitch: 60, mapBearing: -20,
  /* flags */
  flag: 'country', flagSize: '16', flagShape: 'rect', flagEdge: 'shadow', personFlags: 'residence',
  /* ID verification */
  idOff: 'vo', idPsc: 'all',
  /* feedback, navigation, motion */
  toastDur: 3, back: 'one', fade: '150', pulse: 'on',
  /* report */
  repSize: 'A4', repFile: 'name-number-date', repFormer: 'on', repFilingsN: 25,
  logo: 'new',
})
export type Tweaks = typeof T & { mode: string }
const readMode = () => { try { const m = localStorage.getItem(MODE); if (m === 'light' || m === 'dark' || m === 'system') return m; const old = JSON.parse(localStorage.getItem('zulireact2.tweaks') || '{}'); return old.mode === 'dark' || old.mode === 'system' ? old.mode : 'light' } catch { return 'light' } }
export function getTweaks(): Tweaks { return Object.assign({}, T, { mode: readMode() }) }
function fgFor(hex) { const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255; return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.62 ? '#0a0a0a' : '#ffffff' }
const mq = () => window.matchMedia('(prefers-color-scheme: dark)')
export const reducedMotion = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches } catch { return false } }
export function applyTweaks(v: Tweaks) {
  const h = document.documentElement
  const dark = v.mode === 'dark' || (v.mode === 'system' && mq().matches)
  h.classList.toggle('dark', dark)
  h.style.colorScheme = dark ? 'dark' : 'light'
  for (const k of ['base', 'density', 'font', 'width', 'shadow', 'border', 'cardbg', 'stripe', 'initials', 'logo', 'nav', 'layout']) h.dataset[k] = String(v[k])
  for (const k of Object.keys(T)) { const x = v[k]; if (typeof x === 'string') h.setAttribute('data-t-' + k.toLowerCase(), x) }
  h.style.setProperty('--radius', v.radius + 'rem')
  h.style.setProperty('--fs', String(v.fs / 100))
  h.style.setProperty('--z-fade', v.fade + 'ms')
  h.style.setProperty('--z-flag-h', v.flagSize + 'px')
  const p = v.primary, f = fgFor(p)
  h.style.setProperty('--primary', p); h.style.setProperty('--primary-foreground', f); h.style.setProperty('--sidebar-primary', p); h.style.setProperty('--sidebar-primary-foreground', f); h.style.setProperty('--chart-1', p)
  /* The old experimental-panel diff can't come back; drop it. */
  try { localStorage.removeItem('zulireact2.xp') } catch { /* blocked */ }
}
const listeners = new Set<(v: Tweaks) => void>()
/* Mode switches cross-fade (white to charcoal in ~180ms) unless the OS asks for reduced motion. */
function themeFade(run: () => void) {
  const h = document.documentElement, d: any = document
  if (reducedMotion() || d.visibilityState !== 'visible') { run(); return }
  if (d.startViewTransition) {
    h.classList.add('z-theme')
    try { const t = d.startViewTransition(run); t.finished.finally(() => h.classList.remove('z-theme')) } catch { h.classList.remove('z-theme'); run() }
    return
  }
  h.classList.add('z-theme-css'); run(); setTimeout(() => h.classList.remove('z-theme-css'), 220)
}
export function setMode(m: string) {
  try { localStorage.setItem(MODE, m) } catch { /* blocked */ }
  const n = getTweaks(), was = document.documentElement.classList.contains('dark')
  const isDark = n.mode === 'dark' || (n.mode === 'system' && mq().matches)
  const run = () => { applyTweaks(n); listeners.forEach((f) => f(n)) }
  if (was !== isDark) themeFade(run); else run()
}
/* [settings, set] — set only handles 'mode' now. */
export function useTweaks(): [Tweaks, (k: string, val: any) => void] {
  const [v, setV] = useState(getTweaks())
  useEffect(() => { listeners.add(setV); const m = mq(); const f = () => { const t = getTweaks(); if (t.mode === 'system') applyTweaks(t) }; m.addEventListener('change', f); return () => { listeners.delete(setV); m.removeEventListener('change', f) } }, [])
  return [v, (k, val) => { if (k === 'mode') setMode(val) }]
}
