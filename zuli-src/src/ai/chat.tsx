// @ts-nocheck
/* Zuli assistant test (/zuli/test/ only): orbling in Zuli blue, fixed bottom-right; click it and the orb morphs into the
   chat window. Claude answers from the page's Companies House record first and searches the web only for what filings
   can't say. Every reply ends with its exact price, from the API's own usage numbers. */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ArrowUp, X, Ellipsis, FileText, Globe, Building2, UserRound, Check, KeyRound, Trash2, Search, TriangleAlert, Square, ExternalLink, Landmark, Users } from 'lucide-react'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuLabel, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { Orbling } from './orbling'
import { Md } from './md'
import { MODEL, getKey, setKey, runTurn, compactTurn } from './claude'
import { pageContext, systemPrompt, SOURCES, fmtD } from './context'
import { PRICES, PRICES_CHECKED, PRICES_URL, FX_DATE, GBP_PER_USD, fmtUsd, fmtGbp } from './pricing'
import './chat.css'

/* ---------- motion ---------- */
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
/* Damped spring sampled into a CSS linear() easing (stiffness 210, damping 22, mass 1: one soft overshoot, no wobble). */
function spring(k = 210, c = 22, n = 60) {
  const w0 = Math.sqrt(k), z = c / (2 * Math.sqrt(k)), wd = w0 * Math.sqrt(1 - z * z), T = 1.25, pts = []
  for (let i = 0; i <= n; i++) { const t = (i / n) * T; pts.push(1 - Math.exp(-z * w0 * t) * (Math.cos(wd * t) + (z * w0 / wd) * Math.sin(wd * t))) }
  pts[n] = 1; return 'linear(' + pts.map((p) => +p.toFixed(4)).join(', ') + ')'
}
const SPRING = spring(170, 20), SPRING_SOFT = spring(170, 24)
const EASE_OUT = 'cubic-bezier(0.16, 1, 0.3, 1)', EASE_IN = 'cubic-bezier(0.55, 0, 0.75, 0.2)'

function useDark() {
  const [d, set] = useState(() => document.documentElement.classList.contains('dark'))
  useEffect(() => { const o = new MutationObserver(() => set(document.documentElement.classList.contains('dark'))); o.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] }); return () => o.disconnect() }, [])
  return d
}

/* ---------- spend guard (own key, so a soft cap against runaway loops) ---------- */
const CAP_USD = 1, SPENT = 'zuli.ai.spent'
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/London' })
const spentToday = () => { try { const v = JSON.parse(localStorage.getItem(SPENT) || 'null'); return v && v.d === today() ? v.usd : 0 } catch { return 0 } }
const addSpent = (usd) => { try { localStorage.setItem(SPENT, JSON.stringify({ d: today(), usd: spentToday() + usd })) } catch { /* blocked */ } }

const MOOD = { idle: 'idle', reading: 'reading', thinking: 'thinking', searching: 'working', looking: 'reading', typing: 'typing', error: 'error', key: 'asking' }
/* CH names are upper case; the chat reads better in title case (REVOLUT LTD -> Revolut Ltd, TESCO PLC -> Tesco PLC). */
const SMALL = new Set(['and', 'of', 'the', 'for', 'in', 'on', 'at', 'to', 'de'])
export function nice(name) {
  const s = String(name || '').trim(); if (!s || s !== s.toUpperCase()) return s
  return s.toLowerCase().split(/(\s+|-|\(|\))/).map((w, i) => /^(plc|llp|lp|uk|cic|ii|iii|iv)$/.test(w) ? w.toUpperCase() : i && SMALL.has(w) ? w : w.replace(/^([a-z])/, (c) => c.toUpperCase()).replace(/^Mc([a-z])/, (m, c) => 'Mc' + c.toUpperCase())).join('').replace(/\b(\w)'(\w)/g, (m, a, b) => a + "'" + b)
}
const short = (name) => nice(name).replace(/[ ,]+(Ltd|Limited|PLC|LLP|LP|Holdings)\.?$/i, '')
const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, '') } catch { return u } }

/* ---------- sources ---------- */
function srcIcon(s) {
  if (s.kind === 'web') return Globe
  if (s.kind === 'filing') return FileText
  if (/Officers/.test(s.label)) return Users
  if (/Charges/.test(s.label)) return Landmark
  if (/Person|PSC|Director|Secretary|Member/i.test(s.sub || '')) return UserRound
  return Building2
}
function Chip({ s, n, i }) {
  const Ic = srcIcon(s), ext = /^https?:/.test(s.href)
  const main = s.kind === 'web' ? host(s.href) : s.kind === 'filing' ? s.label : nice(s.label)
  const sub = s.kind === 'web' ? '' : s.sub
  return <Tooltip><TooltipTrigger asChild>
    <a className="zc-chip" href={s.href} target={ext ? '_blank' : undefined} rel="noreferrer" style={{ '--i': i }}>
      <span className="zc-chip-n">{n}</span><Ic className="size-3.5 shrink-0" /><span className="truncate">{main}</span>{sub ? <span className="zc-chip-sub">{sub}</span> : null}
    </a></TooltipTrigger>
    <TooltipContent side="top" className="max-w-72"><span className="block font-medium">{s.title || (s.kind === 'web' ? s.title : s.label)}</span>{s.kind === 'web' ? <span className="block opacity-70">{s.href}</span> : s.kind === 'filing' ? <span className="block opacity-70">Filed {s.sub} · opens the filing</span> : <span className="block opacity-70">{s.sub}</span>}</TooltipContent>
  </Tooltip>
}

/* ---------- price note ---------- */
function PriceNote({ cost, model }) {
  const [open, setOpen] = useState(false), ref = useRef(null)
  useEffect(() => { if (open) { const t = setTimeout(() => ref.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 360); return () => clearTimeout(t) } }, [open])
  if (!cost) return null
  const t = cost.tokens, P = PRICES[model], pr = cost.parts
  const row = (l, v, d) => v ? <div className="zc-pr-row"><span>{l}</span><span className="tabular-nums">{d}</span><b className="tabular-nums">{fmtUsd(v)}</b></div> : null
  return <div className="zc-price" ref={ref}>
    <button className="zc-price-btn" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
      <span>This answer cost <b>{fmtUsd(cost.usd)}</b> <span className="opacity-80">({fmtGbp(cost.usd)})</span></span>
      <span className="zc-price-meta">{(t.input + t.cacheWrite + t.cacheRead).toLocaleString('en-GB')} in · {t.output.toLocaleString('en-GB')} out{cost.searches ? ` · ${cost.searches} search${cost.searches > 1 ? 'es' : ''}` : ''}</span>
    </button>
    <div className="zc-pr-wrap" data-open={open}><div className="zc-pr">
      {row('Input', pr.input, `${t.input.toLocaleString('en-GB')} × $${(cost.longTier ? P.long.in : P.in)}/M`)}
      {row('Cache write', pr.cacheWrite, `${t.cacheWrite.toLocaleString('en-GB')} × $${(cost.longTier ? P.long.w5m : P.w5m)}/M`)}
      {row('Cache read', pr.cacheRead, `${t.cacheRead.toLocaleString('en-GB')} × $${(cost.longTier ? P.long.read : P.read)}/M`)}
      {row('Output', pr.output, `${t.output.toLocaleString('en-GB')} × $${(cost.longTier ? P.long.out : P.out)}/M`)}
      {row('Web search', pr.search, `${cost.searches} × $0.01`)}
      <div className="zc-pr-foot">{P.name} · {cost.requests || 1} API call{(cost.requests || 1) > 1 ? 's' : ''} · <a href={PRICES_URL} target="_blank" rel="noreferrer" className="underline underline-offset-2">Anthropic prices</a> checked {PRICES_CHECKED} · £ at {GBP_PER_USD} per $ (ECB, {FX_DATE})</div>
    </div></div>
  </div>
}

/* ---------- steps ---------- */
function Steps({ steps, done }) {
  const [open, setOpen] = useState(false)
  if (!steps.length) return null
  const show = !done || open
  return <div className="zc-steps">
    {done ? <button className="zc-steps-sum" onClick={() => setOpen((o) => !o)}><Check className="size-3.5" />{summary(steps)}<span className="zc-caret" data-open={open} /></button> : null}
    <div className="zc-steps-wrap" data-open={show}><ol className="zc-steps-list">
      {steps.map((s) => { const Ic = s.kind === 'web' ? Globe : s.kind === 'ch' ? Search : FileText
        return <li key={s.id} data-state={s.state} className="zc-step">
          <span className="zc-step-ic">{s.state === 'done' ? <Check className="size-3" /> : <Ic className="size-3" />}</span>
          <span className={s.state === 'run' ? 'zc-shimmer' : ''}>{s.label}</span>
          {s.results ? <span className="zc-step-n">{s.results.length} result{s.results.length === 1 ? '' : 's'}</span> : null}
        </li> })}
    </ol></div>
  </div>
}
function summary(steps) {
  const w = steps.filter((s) => s.kind === 'web').length, c = steps.filter((s) => s.kind === 'ch').length
  const bits = ['Checked the filings']; if (c) bits.push(`${c} Companies House lookup${c > 1 ? 's' : ''}`); if (w) bits.push(`${w} web search${w > 1 ? 'es' : ''}`)
  return bits.join(' · ')
}

/* ---------- one assistant answer ---------- */
function Answer({ m, model }) {
  /* Number every source in order of first use: CH ids from the text, then each web citation at the end of its block. */
  const { blocks, list, idx } = useMemo(() => {
    const list = [], idx = new Map()
    const add = (key, s) => { if (!idx.has(key)) { idx.set(key, list.length + 1); list.push(s) } return idx.get(key) }
    const blocks = m.blocks.filter((b) => !b.pre && b.text.trim()).map((b) => {
      const re = /\[((?:x[A-Z0-9]{8}-)?(?:co|off|chg|o\d+|p\d+|f\d+))\]/g; let x
      while ((x = re.exec(b.text))) { const s = SOURCES.get(x[1]); if (s) add('ch:' + (s.kind === 'filing' ? s.href : s.label + s.href), s) }
      const web = []
      for (const c of b.citations || []) if (c.url) { const n = add('web:' + c.url, { kind: 'web', href: c.url, title: c.title, label: host(c.url) }); if (!web.includes(n)) web.push(n) }
      return { ...b, web }
    })
    return { blocks, list, idx }
  }, [m.blocks, m.v])
  const mark = (id) => { const s = SOURCES.get(id); if (!s) return null; const n = idx.get('ch:' + (s.kind === 'filing' ? s.href : s.label + s.href)); return <Mark n={n} s={s} /> }
  const text = blocks.map((b) => b.text).join('')
  /* Render blocks as one flowing text; web markers go after the block they came from. */
  let joined = ''
  blocks.forEach((b) => { joined += b.text + (b.web.length ? b.web.map((n) => `\u0000${n}\u0000`).join('') : '') })
  const markAny = (id) => mark(id)
  const withWeb = joined.split(/\u0000(\d+)\u0000/)
  const md = withWeb.length > 1 ? webAware(withWeb, list, markAny) : <Md text={joined} mark={markAny} tail={m.done ? null : <span className="zc-caret-type" />} />
  return <div className="zc-a">
    <Steps steps={m.steps} done={m.done} />
    {text ? <div className="zc-text">{md}</div> : null}
    {m.error ? <div className="zc-err"><TriangleAlert className="size-4 shrink-0" /><span>{m.error}</span></div> : null}
    {m.done && list.length ? <div className="zc-chips">{list.map((s, i) => <Chip key={i} s={s} n={i + 1} i={i} />)}</div> : null}
    {m.done && m.cost ? <PriceNote cost={m.cost} model={model} /> : null}
  </div>
}
/* Web markers are spliced in as private tokens; convert them to bracket ids the Md renderer understands. */
function webAware(parts, list, mark) {
  let s = ''
  for (let i = 0; i < parts.length; i++) s += i % 2 ? `[w${parts[i]}]` : parts[i]
  const m2 = (id) => mark(id)
  return <MdWeb text={s} list={list} mark={m2} />
}
function MdWeb({ text, list, mark }) {
  /* Md only knows CH id shapes; swap [wN] for a sentinel CH-shaped id handled here. */
  const map = new Map(); let k = 0
  const t = text.replace(/\[w(\d+)\]/g, (_, n) => { const id = 'o' + (900000 + k++); map.set(id, +n); return `[${id}]` })
  return <Md text={t} mark={(id) => map.has(id) ? <Mark n={map.get(id)} s={list[map.get(id) - 1]} /> : mark(id)} />
}
function Mark({ n, s }) {
  if (!n || !s) return null
  const ext = /^https?:/.test(s.href)
  return <Tooltip><TooltipTrigger asChild><a className="zc-mark" href={s.href} target={ext ? '_blank' : undefined} rel="noreferrer" aria-label={'Source ' + n}>{n}</a></TooltipTrigger>
    <TooltipContent side="top" className="max-w-72"><span className="block font-medium">{s.kind === 'web' ? (s.title || host(s.href)) : s.kind === 'filing' ? `${s.label} · ${s.sub}` : s.label}</span><span className="block opacity-70">{s.kind === 'web' ? host(s.href) : s.kind === 'filing' ? s.title : s.sub}</span></TooltipContent></Tooltip>
}

/* ---------- key form ---------- */
function KeyForm({ onSaved, again }) {
  const [v, set] = useState('')
  return <form className="zc-key" onSubmit={(e) => { e.preventDefault(); if (v.trim()) { setKey(v); onSaved() } }}>
    <div className="zc-key-orb"><Orbling mood="asking" size={64} palette="zuli" heat={false} /></div>
    <h3>{again ? 'Change your Claude API key' : 'Add your Claude API key'}</h3>
    <p>It’s saved in this browser only and sent straight to Anthropic, nowhere else.</p>
    <label className="zc-field"><KeyRound className="size-4" /><input type="password" autoComplete="off" spellCheck={false} placeholder="sk-ant-…" value={v} onChange={(e) => set(e.target.value)} aria-label="Claude API key" /></label>
    <button className="zc-btn" disabled={!v.trim()}>Save key</button>
    <a className="zc-link" href="https://platform.claude.com/settings/keys" target="_blank" rel="noreferrer">Get a key <ExternalLink className="size-3" /></a>
  </form>
}

/* ---------- panel ---------- */
const SUGGEST = (name) => [`What does ${short(name)} actually do?`, `Who owns ${name}?`, 'When are the next accounts due?', 'Who are the directors?']

export function AiTest({ n }) {
  const dark = useDark(), palette = dark ? 'zuli-night' : 'zuli'
  const [open, setOpen] = useState(false), [shown, setShown] = useState(false)
  const [status, setStatus] = useState('idle')
  const [msgs, setMsgs] = useState([])
  const [hasKey, setHasKey] = useState(() => !!getKey()), [keyForm, setKeyForm] = useState(false)
  const [input, setInput] = useState('')
  const [ctx, setCtx] = useState(null)
  const [busy, setBusy] = useState(false)
  const [session, setSession] = useState(0)
  const history = useRef([]), abort = useRef(null), panel = useRef(null), launcher = useRef(null), scroller = useRef(null), ta = useRef(null)
  const name = nice(ctx ? ctx.name : (document.querySelector('h1')?.textContent || 'this company'))

  /* New company page: fresh chat. */
  useEffect(() => { history.current = []; setMsgs([]); setCtx(null); abort.current?.abort() }, [n])
  const ensureCtx = useCallback(async () => { if (ctx && ctx.number === n) return ctx; const c = await pageContext(n); setCtx(c); return c }, [ctx, n])
  useEffect(() => { if (open) ensureCtx().catch(() => {}) }, [open, n])

  /* Orb -> window morph (open) and back (close). The panel's transform origin sits on the launcher's centre. */
  useLayoutEffect(() => {
    const p = panel.current, l = launcher.current; if (!p || !l) return
    const R = reduced()
    if (open) {
      setShown(true); p.dataset.shown = 'true' /* measure the real size before React re-renders */
      const pr = p.getBoundingClientRect(), sx = 56 / pr.width, sy = 56 / pr.height
      if (R) { l.style.opacity = '0'; return }
      l.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(.5)', opacity: 0 }], { duration: 220, easing: EASE_IN, fill: 'forwards' })
      p.animate([{ transform: `scale(${sx}, ${sy})`, borderRadius: `${28 / sx}px / ${28 / sy}px` }, { transform: 'scale(1)', borderRadius: '4px' }], { duration: 760, easing: SPRING })
      p.querySelector('.zc-morph')?.animate([{ opacity: 1 }, { opacity: 1, offset: 0.25 }, { opacity: 0 }], { duration: 520, easing: 'ease-out', fill: 'forwards' })
      p.querySelectorAll('.zc-in').forEach((el, i) => el.animate([{ opacity: 0, transform: 'translateY(10px)', filter: 'blur(4px)' }, { opacity: 1, transform: 'none', filter: 'blur(0)' }], { duration: 520, delay: 110 + i * 60, easing: EASE_OUT, fill: 'backwards' }))
      setTimeout(() => ta.current?.focus({ preventScroll: true }), 380)
    } else if (shown) {
      const pr = p.getBoundingClientRect(), sx = 56 / pr.width, sy = 56 / pr.height
      if (R) { setShown(false); l.style.opacity = '1'; return }
      p.querySelector('.zc-morph')?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, delay: 60, easing: 'ease-in', fill: 'forwards' })
      const a = p.animate([{ transform: 'scale(1)', borderRadius: '4px' }, { transform: `scale(${sx}, ${sy})`, borderRadius: `${28 / sx}px / ${28 / sy}px` }], { duration: 340, easing: 'cubic-bezier(0.5, 0, 0.75, 0)', fill: 'forwards' })
      a.onfinish = () => { setShown(false); a.cancel(); p.querySelector('.zc-morph')?.getAnimations().forEach((x) => x.cancel()) }
      l.getAnimations().forEach((x) => x.cancel())
      l.animate([{ transform: 'scale(.4)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 620, delay: 250, easing: SPRING_SOFT, fill: 'backwards' })
    }
  }, [open])
  useEffect(() => { const f = (e) => { if (e.key === 'Escape' && open) setOpen(false) }; window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f) }, [open])

  /* Keep the newest message in view while it streams. */
  const stick = useRef(true)
  useEffect(() => { const s = scroller.current; if (s && stick.current) s.scrollTo({ top: s.scrollHeight, behavior: busy ? 'auto' : 'smooth' }) }, [msgs, busy])

  const patch = (id, fn) => setMsgs((ms) => ms.map((m) => (m.id === id ? fn({ ...m, v: (m.v || 0) + 1 }) : m)))

  async function ask(q) {
    q = String(q || '').trim(); if (!q || busy) return
    const key = getKey(); if (!key) { setHasKey(false); return }
    if (spentToday() >= CAP_USD) { setMsgs((ms) => [...ms, { id: 'u' + Date.now(), role: 'user', text: q }, { id: 'a' + Date.now(), role: 'assistant', steps: [], blocks: [], done: true, error: `Today’s test spend cap of $${CAP_USD} is reached. It resets at midnight.` }]); return }
    setInput(''); stick.current = true
    const uid = 'u' + Date.now(), aid = 'a' + Date.now()
    setMsgs((ms) => [...ms, { id: uid, role: 'user', text: q }, { id: aid, role: 'assistant', steps: [{ id: 's0', kind: 'file', label: 'Reading the filings', state: 'run' }], blocks: [], done: false }])
    setBusy(true); setStatus('reading')
    const ac = new AbortController(); abort.current = ac
    const mark = history.current.length
    let c
    try { c = await ensureCtx() } catch (e) { patch(aid, (m) => ({ ...m, done: true, steps: [], error: e.message || 'Couldn’t load the company record.' })); setBusy(false); flashError(); return }
    patch(aid, (m) => ({ ...m, steps: m.steps.map((s) => (s.id === 's0' ? { ...s, state: 'done', label: `Checked ${nice(c.name)}’s filings` } : s)) }))
    setStatus('thinking')
    history.current.push({ role: 'user', content: q })
    let costSoFar = null
    const emit = (ev) => {
      if (ev.type === 'thinking') setStatus('thinking')
      else if (ev.type === 'text_start') patch(aid, (m) => ({ ...m, blocks: [...m.blocks, { key: ev.step + ':' + ev.index, text: '', citations: [] }] }))
      else if (ev.type === 'text') { setStatus('typing'); patch(aid, (m) => ({ ...m, blocks: m.blocks.map((b) => (b.key === ev.step + ':' + ev.index ? { ...b, text: b.text + ev.text } : b)) })) }
      else if (ev.type === 'citation') patch(aid, (m) => ({ ...m, blocks: m.blocks.map((b) => (b.key === ev.step + ':' + ev.index ? { ...b, citations: [...b.citations, ev.citation] } : b)) }))
      else if (ev.type === 'search_start') { setStatus('searching'); patch(aid, (m) => ({ ...m, blocks: m.blocks.map((b) => ({ ...b, pre: true })), steps: [...m.steps, { id: 'w' + ev.step + ':' + ev.index, kind: 'web', label: 'Searching the web', state: 'run' }] })) }
      else if (ev.type === 'search_query') patch(aid, (m) => ({ ...m, steps: m.steps.map((s) => (s.id === 'w' + ev.step + ':' + ev.index ? { ...s, sid: ev.id, label: `Searching the web for “${ev.input.query || ''}”` } : s)) }))
      else if (ev.type === 'search_results') { setStatus('looking'); patch(aid, (m) => ({ ...m, steps: m.steps.map((s) => (s.sid === ev.id ? { ...s, state: 'done', label: s.label.replace('Searching the web for', 'Searched the web for'), results: ev.results, error: ev.error } : s)) })) }
      else if (ev.type === 'tool_start') { setStatus('searching'); patch(aid, (m) => ({ ...m, blocks: m.blocks.map((b) => ({ ...b, pre: true })) })) }
      else if (ev.type === 'tool_run') patch(aid, (m) => ({ ...m, steps: [...m.steps, { id: 't' + ev.id, kind: 'ch', label: ev.input && ev.input.action === 'search' ? `Searching Companies House for “${ev.input.query || ''}”` : `Reading company ${ev.input && ev.input.number}`, state: 'run' }] }))
      else if (ev.type === 'tool_done') { setStatus('thinking'); patch(aid, (m) => ({ ...m, steps: m.steps.map((s) => (s.id === 't' + ev.id ? { ...s, state: 'done', label: ev.label } : s)) })) }
      else if (ev.type === 'cost') costSoFar = ev.cost
    }
    try {
      const r = await runTurn({ key, model: MODEL, system: systemPrompt(c), history: history.current, signal: ac.signal, emit })
      compactTurn(history.current, mark)
      addSpent(r.cost.usd); setSession((s) => s + r.cost.usd)
      patch(aid, (m) => ({ ...m, done: true, cost: r.cost, steps: m.steps.map((s) => ({ ...s, state: 'done' })), stopped: r.stop === 'max_tokens' }))
      setStatus('idle')
    } catch (e) {
      history.current.length = mark /* drop the half turn so the next question starts clean */
      if (costSoFar) { addSpent(costSoFar.usd); setSession((s) => s + costSoFar.usd) }
      const aborted = e.name === 'AbortError'
      patch(aid, (m) => ({ ...m, done: true, cost: costSoFar, steps: m.steps.map((s) => ({ ...s, state: 'done' })), error: aborted ? 'Stopped.' : e.message || String(e) }))
      if (e.kind === 'key') setKeyForm(true)
      aborted ? setStatus('idle') : flashError()
    } finally { setBusy(false); abort.current = null }
  }
  const errT = useRef(0)
  function flashError() { setStatus('error'); clearTimeout(errT.current); errT.current = setTimeout(() => setStatus('idle'), 2600) }
  const clear = () => { abort.current?.abort(); history.current = []; setMsgs([]); setStatus('idle') }

  const mood = !hasKey || keyForm ? 'key' : status
  const empty = !msgs.length
  return <div className="zai-test">
    <button ref={launcher} className="zc-launch" data-hidden={shown} onClick={() => setOpen(true)} aria-label={`Ask about ${name}`} aria-expanded={open}>
      <Orbling mood={MOOD[status === 'idle' ? 'idle' : status]} size={60} palette={palette} label="Zuli assistant" />
      <span className="zc-launch-tip">Ask about {name}</span>
    </button>
    <section ref={panel} className="zc-panel" data-shown={shown} aria-label="Zuli assistant" role="dialog" aria-hidden={!shown}>
      <span className="zc-morph" aria-hidden />
      <header className="zc-head zc-in">
        <Orbling mood={mood === 'key' ? 'idle' : MOOD[mood]} size={30} palette={palette} heat={false} />
        <div className="min-w-0 flex-1"><div className="zc-title">Zuli Assistant</div><div className="zc-sub truncate">{status === 'idle' || mood === 'key' ? name : status === 'reading' ? 'Reading the filings…' : status === 'thinking' ? 'Thinking…' : status === 'searching' ? 'Searching…' : status === 'looking' ? 'Reading results…' : status === 'typing' ? 'Writing…' : status === 'error' ? 'Something went wrong' : name}</div></div>
        <DropdownMenu><DropdownMenuTrigger asChild><button className="zc-icon" aria-label="More"><Ellipsis className="size-4" /></button></DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-60 zc-menu">
            <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">{PRICES[MODEL].name} · web search on</DropdownMenuLabel>
            <DropdownMenuItem onSelect={clear} disabled={empty}><Trash2 />Clear chat</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => setKeyForm(true)}><KeyRound />Change Claude key</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">Spent today <b className="text-foreground">{fmtUsd(spentToday())}</b> of ${CAP_USD} cap</DropdownMenuLabel>
          </DropdownMenuContent></DropdownMenu>
        <button className="zc-icon" onClick={() => setOpen(false)} aria-label="Close"><X className="size-4" /></button>
      </header>
      <div className="zc-body zc-in" ref={scroller} onScroll={(e) => { const s = e.currentTarget; stick.current = s.scrollHeight - s.scrollTop - s.clientHeight < 40 }}>
        {!hasKey || keyForm ? <KeyForm again={hasKey} onSaved={() => { setHasKey(true); setKeyForm(false) }} /> : empty ? <div className="zc-empty">
          <div className="zc-empty-orb"><Orbling mood={status === 'idle' ? 'idle' : MOOD[status]} size={76} palette={palette} /></div>
          <h3>Ask about {name}</h3>
          <p>Owners, directors, filings and dates, or what the company actually does.</p>
          <div className="zc-sugg">{SUGGEST(name).map((s, i) => <button key={s} style={{ '--i': i }} onClick={() => ask(s)}>{s}<ArrowUp className="size-3.5 rotate-45" /></button>)}</div>
        </div> : <div className="zc-thread">{msgs.map((m) => m.role === 'user' ? <div key={m.id} className="zc-q">{m.text}</div> : <Answer key={m.id} m={m} model={MODEL} />)}</div>}
      </div>
      {hasKey && !keyForm ? <form className="zc-compose zc-in" onSubmit={(e) => { e.preventDefault(); ask(input) }}>
        <textarea ref={ta} rows={1} value={input} placeholder={`Ask about ${name}…`} onChange={(e) => { setInput(e.target.value); e.target.style.height = 'auto'; e.target.style.height = Math.min(120, e.target.scrollHeight) + 'px' }} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ask(input) } }} />
        {busy ? <button type="button" className="zc-send" onClick={() => abort.current?.abort()} aria-label="Stop"><Square className="size-3 fill-current" /></button> : <button className="zc-send" disabled={!input.trim()} aria-label="Send"><ArrowUp className="size-4" /></button>}
      </form> : null}
      {hasKey && !keyForm ? <div className="zc-foot zc-in">{session ? <>This chat <b>{fmtUsd(session)}</b> · </> : null}{PRICES[MODEL].name.replace('Claude ', '')} · web search only when needed</div> : null}
    </section>
  </div>
}
