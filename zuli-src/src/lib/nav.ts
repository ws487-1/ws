// @ts-nocheck
/* Back link, trail and scroll memory (consultation 2, items 10–11).
   - A click on an in-page link (inside .z-content) records where you came from. Sidebar, header, search and command
     palette navigation don't, so they reset the trail.
   - Back link: one level (only the page you came from).
   - Our Back button calls history.back() when the previous history entry is the origin, so scroll is restored and no loop
     is created; otherwise it navigates.
   - Scroll position is kept per route key in sessionStorage and restored on browser Back/Forward and our Back. */
import { keyOf } from './router'
const TK = 'zuli.trail', SK = 'zuli.scroll'
const ss = { get(k, d) { try { return JSON.parse(sessionStorage.getItem(k) || 'null') ?? d } catch { return d } }, set(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)) } catch { /* blocked */ } } }
const pathOf = (key) => String(key || '').replace(/^#/, '').split('?')[0] || '/'
/* Keys are the router's slug-free form, so /company/123/old-name and /company/123/new-name are the same page. */
const curKey = () => keyOf(location.hash || '#/')
const pageName = () => (document.title || '').replace(/ · Zuli$/, '') || 'previous page'
export const trail = () => ss.get(TK, { at: '', items: [] })
let lastKey = curKey(), samePage = false, lastZ = '', lastLen = -1

/* Called from a document-level click listener (see install()). */
function record(toHref) {
  const to = keyOf(toHref), from = curKey()
  if (pathOf(to) === pathOf(from)) return
  /* t434u: nothing opened from Home gets a Back button; Home is the start page, and the sidebar/logo are the way back. */
  if (pathOf(from) === '/') return
  const t = trail(), cap = 1
  let items = (t.at === pathOf(from) ? t.items : []).concat({ key: from, href: location.hash || '#/', name: pageName() })
  const loop = items.findIndex((x) => pathOf(x.key) === pathOf(to))
  if (loop >= 0) items = items.slice(0, loop) /* A → X → A: going "forward" to A collapses the loop */
  ss.set(TK, { at: pathOf(to), items: items.slice(-cap), pushed: true })
}
/* On every route change: keep the trail if we arrived by a recorded click, pop it when we went back to its last page,
   otherwise clear it. */
export function onRoute(key) {
  const t = trail(), p = pathOf(key)
  if (t.at === p) { /* recorded click or a same-page change (tabs, filters) */ }
  else if (t.items.length && pathOf(t.items[t.items.length - 1].key) === p) ss.set(TK, { at: p, items: t.items.slice(0, -1) })
  else if (t.at || t.items.length) ss.set(TK, { at: '', items: [] })
  /* Back/Forward (or a reload) lands on a history entry we've already stamped; every new navigation (link, location.hash,
     location.replace) creates an unstamped one. Chrome fires popstate for plain fragment links too, so popstate alone
     can't tell them apart. */
  const st0 = history.state || {}
  const wasPop = !!st0.zprev
  const prev = lastKey; lastKey = key
  samePage = pathOf(prev) === p && prev !== key
  /* A same-page change made with location.replace (Officers Table/Changes, ranges) swaps the entry rather than adding
     one, so it inherits the replaced entry's origin; otherwise Back-to-company would stop using history.back (t433u). */
  const replaced = samePage && !wasPop && history.length === lastLen && lastZ
  const z = wasPop ? st0.zprev : replaced ? lastZ : prev || key
  try { if (!wasPop) history.replaceState({ ...st0, zprev: z }, '') } catch { /* ignore */ }
  lastZ = z; lastLen = history.length
  return wasPop
}
export function backItems(key) { const t = trail(); return t.at === pathOf(key) ? t.items : [] }
export function goBackTo(item, stepsBack) {
  const st = history.state || {}
  if (stepsBack === 1 && st.zprev && pathOf(st.zprev) === pathOf(item.key)) { history.back(); return }
  restoreNext = item.key
  location.hash = item.href || '#' + item.key
}
/* Scroll memory */
let restoreNext = '', nextY = -1
/* A pager asks for a specific landing spot on the next same-page change. */
export const scrollNext = (y) => { nextY = y }
const saveScroll = () => { const m = ss.get(SK, {}); m[lastKey] = Math.round(window.scrollY); const ks = Object.keys(m); if (ks.length > 80) delete m[ks[0]]; ss.set(SK, m) }
export function restoreScroll(key, wasPop) {
  const want = wasPop || restoreNext === key ? (ss.get(SK, {})[key] || 0) : 0
  restoreNext = ''
  if (nextY >= 0 && samePage && !wasPop) { const y = nextY; nextY = -1; window.scrollTo(0, y); return }
  nextY = -1
  if (!want) { if (!samePage) window.scrollTo(0, 0); return }
  let tries = 0
  const tick = () => { if (document.documentElement.scrollHeight - window.innerHeight >= want - 4 || tries > 40) { window.scrollTo(0, want); return } tries++; window.scrollTo(0, want); setTimeout(tick, 50) }
  requestAnimationFrame(tick)
}
let installed = false
export function install() {
  if (installed) return; installed = true
  try { history.scrollRestoration = 'manual' } catch { /* old browser */ }
  let tm = 0
  window.addEventListener('scroll', () => { clearTimeout(tm); tm = window.setTimeout(saveScroll, 120) }, { passive: true })
  /* Capture phase so the scroll is saved before the route changes. */
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    const a = e.target && e.target.closest && e.target.closest('a[href^="#/"]')
    if (!a || a.target === '_blank') return
    saveScroll()
    if (a.closest('.z-content') && !a.closest('[data-no-trail]')) record(a.getAttribute('href'))
  }, true)
}
