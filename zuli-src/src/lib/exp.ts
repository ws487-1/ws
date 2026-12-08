// @ts-nocheck
/* Experiments (t433u, 8 Dec 2026). Everything Will can fiddle with lives in one hidden floating panel
   (components/z/exp-panel.tsx, opened by tapping the account icon again while its menu is open). Stored in this
   browser only ('zuli.exp'); defaults are the live look. Dimensions land on <html> as CSS variables (zuli.css), the rest
   is read by components through useExp(). Profile pictures keep their own store (lib/avatars.ts, 'zuli.avatars'). */
import { useEffect, useState } from 'react'
const KEY = 'zuli.exp'
export const EXP_DEFAULTS = Object.freeze({
  /* Dimensions, px. Defaults are the live values rounded (the root font is 95%, so md:p-6 is 22.8px, the compact tile
     gap 9.5px and tile padding 15.2px). Each only overrides the stock CSS once it's moved off its default. */
  expTop: 23, // top gap on expanded tiles (Officers, Filing history, Charges pages)
  gutX: 23, // space between the sidebar and the content (left and right)
  gutY: 23, // space between the top bar and the content
  tileGap: 10, // gap between tiles
  tilePad: 15, // padding inside tiles
  /* Company status ("Active", "Dissolved", …) */
  stFormat: 'bold', // bold | plain | black | accent | dot | label
  stPos: 'above', // above | after | meta
  stLists: 'off', // on = same format in lists (search, saved, appointments)
  /* Officers tile footer ("4 more current and 5 former on the full list") */
  offFoot: 'accent', // accent | original | muted | black | button | header | hidden
  /* Overview actions (Save, Alerts, Download report) */
  actions: 'separate', // separate | menu | split | icons | more
  mapInMenu: 'off', // on = Map button moves into the actions menu (menu / split / more variants)
})
export type Exp = typeof EXP_DEFAULTS
const read = (): Exp => { try { return Object.assign({}, EXP_DEFAULTS, JSON.parse(localStorage.getItem(KEY) || '{}')) } catch { return { ...EXP_DEFAULTS } } }
let cur = read()
const subs = new Set<(v: Exp) => void>()
export const getExp = () => cur
export function applyExp(v = cur) {
  const h = document.documentElement
  for (const [k, a, css] of [['expTop', 'data-x-exptop', '--x-exptop'], ['gutX', 'data-x-gutx', '--x-gutx'], ['gutY', 'data-x-guty', '--x-guty'], ['tilePad', 'data-x-pad', '--x-pad']]) {
    const on = v[k] !== EXP_DEFAULTS[k]; h.toggleAttribute(a, on); if (on) h.style.setProperty(css, v[k] + 'px'); else h.style.removeProperty(css)
  }
  if (v.tileGap !== EXP_DEFAULTS.tileGap) h.style.setProperty('--gap', v.tileGap + 'px'); else h.style.removeProperty('--gap')
}
export function setExp(patch: Partial<Exp> | null) {
  cur = patch === null ? { ...EXP_DEFAULTS } : Object.assign({}, cur, patch)
  try { if (patch === null) localStorage.removeItem(KEY); else localStorage.setItem(KEY, JSON.stringify(cur)) } catch { /* blocked */ }
  applyExp(cur); subs.forEach((f) => f(cur))
}
export const expIsDefault = (v = cur) => Object.keys(EXP_DEFAULTS).every((k) => v[k] === EXP_DEFAULTS[k])
export function useExp(): Exp {
  const [v, setV] = useState(cur)
  useEffect(() => { subs.add(setV); setV(cur); return () => { subs.delete(setV) } }, [])
  return v
}
if (typeof window !== 'undefined') {
  applyExp(cur)
  window.addEventListener('storage', (e) => { if (e.key === KEY) { cur = read(); applyExp(cur); subs.forEach((f) => f(cur)) } })
}
/* Panel open state (one panel for the whole app). */
let open = false
const osubs = new Set<(o: boolean) => void>()
export const setExpPanel = (o: boolean) => { open = o; osubs.forEach((f) => f(o)) }
export function useExpPanel(): boolean {
  const [o, setO] = useState(open)
  useEffect(() => { osubs.add(setO); return () => { osubs.delete(setO) } }, [])
  return o
}
