// @ts-nocheck
/* Experimental avatar settings (Will, t431u, 8 Dec 2026). Stored in this browser only ('zuli.avatars').
   DEFAULTS are Will's choice (t432u, 8 Dec 2026): people in accent shades, initials shown, two letters; companies as
   the accent tint with the building icon; full strength, normal size, circles. Users who picked their own settings in
   the Experimental section keep them (their choices are stored under 'zuli.avatars').
   Ini/CoMark (components/z/bits) read these via useAvatars() and re-render live when Settings changes them. */
import './expmigrate'
import { useEffect, useState } from 'react'
const KEY = 'zuli.avatars'
export const AV_DEFAULTS = Object.freeze({
  colour: 'accent', // default | accent | mono | multi | custom
  hueFrom: 200, hueTo: 260, // custom range, degrees (oklch hue)
  initials: 'on', // on | off (icon instead)
  letters: 2, // 1 | 2
  opacity: 100, // background strength, 0–100 %
  size: 105, // 70–150 % (Will, t434u)
  shape: 'circle', // circle | rounded | square
  company: 'accent-icon', // icon | accent-icon | accent-initials | outline | mono-initials | none
})
export type AvSettings = typeof AV_DEFAULTS
const read = (): AvSettings => { try { return Object.assign({}, AV_DEFAULTS, JSON.parse(localStorage.getItem(KEY) || '{}')) } catch { return { ...AV_DEFAULTS } } }
let cur = read()
const subs = new Set<(v: AvSettings) => void>()
export const getAvatars = () => cur
export function setAvatars(patch: Partial<AvSettings> | null) {
  cur = patch === null ? { ...AV_DEFAULTS } : Object.assign({}, cur, patch)
  try { if (patch === null) localStorage.removeItem(KEY); else localStorage.setItem(KEY, JSON.stringify(cur)) } catch { /* blocked */ }
  subs.forEach((f) => f(cur))
}
export const isDefault = (v = cur) => Object.keys(AV_DEFAULTS).every((k) => v[k] === AV_DEFAULTS[k])
export function useAvatars(): AvSettings {
  const [v, setV] = useState(cur)
  useEffect(() => { subs.add(setV); setV(cur); return () => { subs.delete(setV) } }, [])
  return v
}
/* Other tabs: pick up changes made in Settings elsewhere. */
if (typeof window !== 'undefined') window.addEventListener('storage', (e) => { if (e.key === KEY) { cur = read(); subs.forEach((f) => f(cur)) } })

/* Stable 0..1 position and 1..6 shade per name (same hash as before, so default shades don't move). */
export const hashOf = (n) => { let h = 0; for (const c of String(n || '')) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h }
const ACC = 'var(--z-accent)', FG = 'var(--foreground)', BG = 'var(--background)', PRI = 'var(--primary)'
const mix = (a, p, b) => `color-mix(in oklab, ${a} ${p}%, ${b})`
/* Six shades per palette, [background, text]; 'default' matches the .ini.b1–b6 CSS. */
const SHADES = {
  default: [[mix(PRI, 8, BG), PRI], [mix(PRI, 13, BG), PRI], [mix(PRI, 18, BG), PRI], [mix(PRI, 24, BG), PRI], [PRI, 'var(--primary-foreground)'], [mix(PRI, 70, FG), 'var(--primary-foreground)']],
  accent: [[mix(ACC, 10, BG), 'var(--z-accent-ink)'], [mix(ACC, 16, BG), 'var(--z-accent-ink)'], [mix(ACC, 23, BG), 'var(--z-accent-ink)'], [mix(ACC, 32, BG), 'var(--z-accent-ink)'], [ACC, 'var(--z-accent-on)'], [mix(ACC, 70, FG), BG]],
  mono: [[mix(FG, 5, BG), FG], [mix(FG, 9, BG), FG], [mix(FG, 14, BG), FG], [mix(FG, 20, BG), FG], [FG, BG], [mix(FG, 70, BG), BG]],
}
/* Hue palettes: multi spans red → blue only (no pink/purple, per Zuli rules); custom is Will's own range. */
const hueOf = (v, h) => { const t = (h % 1000) / 999; const a = v.colour === 'multi' ? 15 : +v.hueFrom, b = v.colour === 'multi' ? 250 : +v.hueTo; return Math.round(a + (b - a) * t) }
const hued = (H) => [`oklch(var(--av-bg-l) var(--av-bg-c) ${H})`, `oklch(var(--av-fg-l) var(--av-fg-c) ${H})`]
const fade = (c, op) => (op >= 100 ? c : mix(c, op, 'transparent'))

/* Person colours: null = leave it to the stock CSS (default palette at full strength). */
export function personColours(v: AvSettings, name) {
  if (v.colour === 'default' && v.opacity >= 100) return null
  const h = hashOf(name), [bg, fg] = v.colour === 'multi' || v.colour === 'custom' ? hued(hueOf(v, h)) : (SHADES[v.colour] || SHADES.default)[h % 6]
  /* Faint backgrounds: light text on the solid shades would vanish, so use the palette's ink colour instead. */
  const ink = { default: PRI, accent: 'var(--z-accent-ink)', mono: FG }[v.colour]
  return { background: fade(bg, v.opacity), color: v.opacity < 60 && ink ? ink : fg }
}
/* Company styles. */
export function companyColours(v: AvSettings) {
  switch (v.company) {
    case 'accent-icon': return { background: fade(mix(ACC, 14, BG), v.opacity), color: 'var(--z-accent-ink)' }
    case 'accent-initials': return { background: fade(ACC, v.opacity), color: v.opacity < 60 ? 'var(--z-accent-ink)' : 'var(--z-accent-on)' }
    case 'outline': return { background: 'transparent', color: 'var(--z-accent-ink)', boxShadow: `inset 0 0 0 1.5px ${fade(ACC, Math.max(v.opacity, 35))}` }
    case 'mono-initials': return { background: fade(mix(FG, 9, BG), v.opacity), color: FG }
    default: return v.opacity >= 100 ? null : { background: fade('var(--muted)', v.opacity) }
  }
}
export const companyUsesInitials = (v: AvSettings) => v.initials === 'on' && (v.company === 'accent-initials' || v.company === 'outline' || v.company === 'mono-initials')
export const radiusOf = (v: AvSettings) => (v.shape === 'square' ? '2px' : v.shape === 'rounded' ? 'calc(var(--radius) + 2px)' : null)
