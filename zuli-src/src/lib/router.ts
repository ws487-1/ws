import { useSyncExternalStore } from 'react'
import { flushSync } from 'react-dom'
// Hash routing (#/company/09446231) so every deep link works on GitHub Pages without a server rewrite.
/* Each route change runs inside a same-document View Transition (when the browser has it and reduced motion is off) so
   the content area fades out to the background and the new page fades in. CSS in zuli.css (z-main). */
const canVT = () => typeof document !== 'undefined' && 'startViewTransition' in document && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
if (typeof document !== 'undefined' && canVT()) document.documentElement.classList.add('z-vt')
/* t433u: a change that stays on the same company page (Officers Table/Changes, Charges tabs, Filing history filters and
   pager, all in the query string) skips the cross-fade: the page isn't remounted (App keys company pages by path), so
   fading the whole content area out and in only made it flicker. */
let lastHash = typeof window !== 'undefined' ? window.location.hash || '#/' : '#/'
const sameCompanyPage = (a: string, b: string) => { const x = parse(a), y = parse(b); return x.parts[0] === 'company' && x.path === y.path }
const sub = (cb: () => void) => {
  const h = () => {
    const prev = lastHash, next = window.location.hash || '#/'; lastHash = next
    if (!canVT() || document.visibilityState !== 'visible' || sameCompanyPage(prev, next)) { cb(); return }
    try { (document as any).startViewTransition(() => flushSync(cb)) } catch { cb() }
  }
  window.addEventListener('hashchange', h); return () => window.removeEventListener('hashchange', h)
}
const snap = () => window.location.hash || '#/'
export type Route = { path: string; parts: string[]; q: URLSearchParams; key: string; raw: string }
/* URL scheme (consultation 5). The id/number is canonical; the name slug after it is for people and search engines and is
   ignored when routing, then rewritten in place (replaceState) to the current name once the page knows it.
     #/company/08804411/revolut-ltd[/officers|/filings|/charges]
     #/officer/<officerId>/<name-slug>[?also=<id>,<id>]   (CH sometimes splits one person over several officer IDs)
     #/psc/<pscId>/<name-slug>    #/disqualified/<id>/<name-slug>[?k=corporate]
   Old links (#/company/08804411, #/company/08804411/officers, #/person?id=…, ?psc=…, ?disq=…) keep working.
   Internally company routes parse to ['company', n, sub?] and people to ['person'] with ?id= / ?psc= / ?disq=, and the
   route key is built from that form, so a slug change never remounts the page or loses scroll/back state. */
const SUBS = new Set(['officers', 'filings', 'charges'])
const PEOPLE = { officer: 'id', psc: 'psc', disqualified: 'disq' }
export function slugify(name: string) {
  let s = String(name || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/&/g, ' and ').replace(/['\u2018\u2019`]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
  if (s.length > 80) s = s.slice(0, 80).replace(/-[^-]*$/, '')
  return SUBS.has(s) ? s + '-co' : s
}
export function parse(hash: string): Route {
  const h = hash.replace(/^#/, '') || '/'
  const i = h.indexOf('?'), p = i < 0 ? h : h.slice(0, i), qs = i < 0 ? '' : h.slice(i + 1)
  let parts = (p.startsWith('/') ? p : '/' + p).split('/').filter(Boolean).map((x) => { try { return decodeURIComponent(x) } catch { return x } })
  const q = new URLSearchParams(qs)
  if (parts[0] === 'company' && parts[1]) {
    const rest = parts.slice(2)
    if (rest.length && !SUBS.has(rest[0])) rest.shift()
    const n = String(parts[1]).replace(/\s+/g, '').toUpperCase(), nn = /^\d+$/.test(n) ? n.padStart(8, '0') : n
    parts = ['company', nn].concat(rest.slice(0, 1))
  } else if (PEOPLE[parts[0]] && parts[1]) {
    const k = PEOPLE[parts[0]], id = parts[1]
    if (k === 'id') { const also = (q.get('also') || '').split(',').filter(Boolean); q.delete('also'); q.set('id', [id].concat(also).join(',')) } else q.set(k, id)
    parts = ['person']
  }
  const path = '/' + parts.join('/'), qk = new URLSearchParams(q); qk.sort(); const qq = qk.toString()
  return { path, parts, q, key: path + (qq ? '?' + qq : ''), raw: h }
}
/* Stable key for any hash (used by the back trail and scroll memory too). */
export const keyOf = (hash: string) => parse(hash || '#/').key
export function useRoute(): Route { return parse(useSyncExternalStore(sub, snap)) }
export const go = (to: string) => { window.location.hash = to.startsWith('#') ? to : '#' + to }
export const withParams = (base: string, params: Record<string, unknown>) => {
  const s = new URLSearchParams(Object.entries(params).filter(([k, v]) => v != null && v !== '' && !(k === 'page' && +(v as any) === 1)).map(([k, v]) => [k, String(v)])).toString()
  return s ? base + '?' + s : base
}
/* Names seen anywhere in the app (search results, loaded profiles), so links built from a bare number or ID still carry
   the slug. Missing names just give a slug-less link, which the page then rewrites. */
const NAMES = new Map<string, string>()
export const rememberName = (k: string, name?: string) => { if (k && name) NAMES.set(k, String(name)) }
const tail = (k: string, name?: string) => { rememberName(k, name); const s = slugify(NAMES.get(k) || ''); return s ? '/' + s : '' }
const enc = encodeURIComponent
const co = (n: string, name?: string) => '#/company/' + enc(n) + tail('c:' + n, name)
const ids = (x: string | string[]) => [].concat(x as any).filter(Boolean) as string[]
export const U = {
  home: () => '#/',
  search: (p: Record<string, unknown>) => '#' + withParams('/search', p),
  company: (n: string, name?: string) => co(n, name),
  officers: (n: string, view?: string, name?: string) => co(n, name) + '/officers' + (view ? '?view=' + view : ''),
  filings: (n: string, name?: string) => co(n, name) + '/filings',
  charges: (n: string, name?: string) => co(n, name) + '/charges',
  person: (x: string | string[], name?: string) => { const [id, ...also] = ids(x); return '#/officer/' + enc(id) + tail('o:' + id, name) + (also.length ? '?also=' + also.map(enc).join(',') : '') },
  psc: (id: string, name?: string) => '#/psc/' + enc(id) + tail('p:' + id, name),
  disq: (kind: string, id: string, name?: string) => '#/disqualified/' + enc(id) + tail('d:' + id, name) + (kind === 'corporate' ? '?k=corporate' : ''),
}
/* Rewrite the address bar to the canonical form of the page we're on (no new history entry, no hashchange). Keeps the
   current sub-page and query. */
export function canonical(href: string) {
  try {
    const cur = location.hash || '#/'
    const qi = cur.indexOf('?'), qs = qi < 0 ? '' : cur.slice(qi + 1)
    const keep = new URLSearchParams(qs); for (const k of ['id', 'psc', 'disq', 'also', 'k']) keep.delete(k)
    const hi = href.indexOf('?'), base = hi < 0 ? href : href.slice(0, hi), own = new URLSearchParams(hi < 0 ? '' : href.slice(hi + 1))
    keep.forEach((v, k) => { if (!own.has(k)) own.set(k, v) })
    const next = base + (own.toString() ? '?' + own.toString() : '')
    if (next !== cur && keyOf(next) === keyOf(cur)) history.replaceState(history.state, '', location.pathname + location.search + next)
  } catch { /* ignore */ }
}
