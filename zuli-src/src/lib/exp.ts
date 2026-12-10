// @ts-nocheck
/* Experiments (t433u, 8 Dec 2026; defaults and clean-slate reset t434u, 10 Dec 2026). Everything Will can fiddle with lives in one hidden floating panel
   (components/z/exp-panel.tsx, opened by tapping the account icon again while its menu is open). Stored in this
   browser only ('zuli.exp'); defaults are the live look. Dimensions land on <html> as CSS variables (zuli.css), the rest
   is read by components through useExp(). Profile pictures keep their own store (lib/avatars.ts, 'zuli.avatars'). */
import './expmigrate'
import { useEffect, useState } from 'react'
const KEY = 'zuli.exp'
export const EXP_DEFAULTS = Object.freeze({
  /* Dimensions, px. Will's values (t434u, 10 Dec 2026). */
  expTop: 10, // top gap on expanded tiles (Officers, Filing history, Charges pages)
  gutX: 13, // space between the sidebar and the content (left and right)
  gutY: 13, // space between the top bar and the content
  tileGap: 8, // gap between tiles
  tilePad: 13, // padding inside tiles
  /* Company status ("Active", "Dissolved", …) */
  stFormat: 'bolder', // bolder (default) | bold (original semibold) | plain | black | caps | accent | dot | label
  stPos: 'above', // above | after | meta
  stLists: 'on', // on = same format in lists (search, saved, appointments); off = lists keep the original look
  stColour: 'soft', // soft (default) | softer | original
  stWeight: 'auto', // auto (the format's own weight) | 500 | 600 | 700 | 800
  stSize: 'default', // default | sm | lg
  stCase: 'normal', // normal | upper | small
  /* Officers tile footer ("View 4 more current and 5 former") */
  offFoot: 'accent', // accent | original | muted | black | button | header | hidden
  /* Overview actions (Save, Alerts, Download report) */
  actions: 'split', // separate | menu | split | icons | more
  mapInMenu: 'on', // on = Map moves into the actions menu (menu / split / more variants)
})
export type Exp = typeof EXP_DEFAULTS
const read = (): Exp => { try { return Object.assign({}, EXP_DEFAULTS, JSON.parse(localStorage.getItem(KEY) || '{}')) } catch { return { ...EXP_DEFAULTS } } }
let cur = read()
const subs = new Set<(v: Exp) => void>()
export const getExp = () => cur
export function applyExp(v = cur) {
  /* The defaults differ from the stock CSS (22.8px gutters, 9.5px gap, 15.2px padding), so these are always applied. */
  const h = document.documentElement
  for (const [k, a, css] of [['expTop', 'data-x-exptop', '--x-exptop'], ['gutX', 'data-x-gutx', '--x-gutx'], ['gutY', 'data-x-guty', '--x-guty'], ['tilePad', 'data-x-pad', '--x-pad']]) { h.setAttribute(a, ''); h.style.setProperty(css, v[k] + 'px') }
  h.style.setProperty('--gap', v.tileGap + 'px')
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
