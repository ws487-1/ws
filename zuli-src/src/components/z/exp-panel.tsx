// @ts-nocheck
/* Hidden experiments panel (t433u, 8 Dec 2026). Opened by tapping the account icon (top bar or sidebar footer) a second
   time while its menu is open. Floating and non-blocking: no overlay, the page stays usable and scrollable underneath.
   Drag it by the title bar; position is remembered. Every change applies at once and is saved in this browser only
   (lib/exp.ts 'zuli.exp', profile pictures in lib/avatars.ts 'zuli.avatars'). Replaces Settings → Experimental. */
import { useEffect, useRef, useState } from 'react'
import { Check, Copy, FlaskConical, GripHorizontal, RotateCcw, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { useAvatars, setAvatars, isDefault, AV_DEFAULTS } from '@/lib/avatars'
import { useExp, setExp, expIsDefault, EXP_DEFAULTS, setExpPanel, useExpPanel } from '@/lib/exp'
import { Ini, CoMark, St } from './bits'
import { note } from '@/lib/toast'
import { cn } from '@/lib/utils'

const POS = 'zuli.exp.pos'
const ST_KEYS = ['stFormat', 'stPos', 'stLists', 'stColour', 'stWeight', 'stSize', 'stCase']
const COLOURS = [['default', 'Zuli blue shades (original)'], ['accent', 'Accent shades (default)'], ['mono', 'Greyscale'], ['multi', 'Multi-colour'], ['custom', 'Custom hue range']]
const COMPANY = [['icon', 'Grey, building icon (original)'], ['accent-icon', 'Accent tint, building icon (default)'], ['accent-initials', 'Accent with initials'], ['outline', 'Accent outline with initials'], ['mono-initials', 'Grey with initials'], ['none', 'No marker']]
const ST_FORMAT = [['bolder', 'Coloured, bold (default)'], ['bold', 'Coloured, semibold (original)'], ['plain', 'Coloured, regular weight'], ['black', 'Black text'], ['caps', 'Black small caps'], ['accent', 'Accent for active'], ['dot', 'Coloured dot + black text'], ['label', 'Uppercase tracked label']]
const ST_COLOUR = [['soft', 'Softer (default)'], ['softer', 'Softest'], ['original', 'Original']]
const ST_WEIGHT = [['auto', 'From the format (default)'], ['500', 'Medium 500'], ['600', 'Semibold 600'], ['700', 'Bold 700'], ['800', 'Extra bold 800']]
const ST_SIZE = [['default', 'Default'], ['sm', 'Smaller'], ['lg', 'Larger']]
const ST_CASE = [['normal', 'As written (default)'], ['upper', 'Uppercase, tracked'], ['small', 'Small caps']]
const ST_POS = [['above', 'Above the name (default)'], ['after', 'After the name'], ['meta', 'Start of the company type / number line']]
const FOOT = [['accent', 'Accent link (default)'], ['original', 'Old blue link (original)'], ['muted', 'Grey link'], ['black', 'Black link'], ['button', '"View all N officers" button'], ['header', 'Counts in the tile header only'], ['hidden', 'Hidden']]
const ACTIONS = [['separate', 'Separate buttons (original)'], ['menu', 'Single "Actions" dropdown'], ['split', 'Split button: Save + menu (default)'], ['icons', 'Icon-only row with tooltips'], ['more', 'Save + "…" more menu']]
/* Where to see each status (real companies; numbers link straight to the overview). */
const ST_EXAMPLES = [['Active', 'green', '08804411', 'Revolut'], ['Dissolved', 'red', 'NI628461', 'Galgorm Castle Florist'], ['Liquidation', 'red', 'NI628557', 'iPrint and Design'], ['In administration', 'red', '12401266', 'Appletree Farm Cressing'], ['Receivership', 'red', 'OC411283', 'Absolute Lyon Way LLP'], ['Voluntary arrangement', 'red', '11293156', 'Clear Pay Contracts'], ['Insolvency proceedings', 'red', '10385935', 'Octevo Housing Solutions'], ['Converted / closed', 'amber', '12543499', 'Bury Veterans Hub Cafe CIC'], ['Removed', 'grey', 'OE001803', 'Denvale Properties'], ['Open', 'green', 'BR017389', 'Burnt Toast Interactive'], ['Closed', 'grey', 'BR017426', 'AXA Real Estate']]

function Row({ label, value = null, children }) {
  return <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-1.5"><div className="flex items-baseline justify-between gap-2"><Label className="text-xs font-medium">{label}</Label>{value != null ? <span className="text-xs tabular-nums text-muted-foreground">{value}</span> : null}</div>{children}</div>
}
const Sel = ({ value, opts, onChange, label }) => <Select value={String(value)} onValueChange={onChange}><SelectTrigger size="sm" className="w-full" aria-label={label}><SelectValue /></SelectTrigger><SelectContent>{opts.map(([k, l]) => <SelectItem key={k} value={k}>{l}</SelectItem>)}</SelectContent></Select>
const Seg = ({ value, opts, onChange, label, disabled = false }) => <ToggleGroup type="single" variant="outline" size="sm" value={String(value)} onValueChange={(x) => x && onChange(x)} aria-label={label} disabled={disabled} className="w-full">{opts.map(([k, l]) => <ToggleGroupItem key={k} value={k} className="flex-1 px-2 text-xs">{l}</ToggleGroupItem>)}</ToggleGroup>
const Sl = ({ value, onChange, min, max, step = 1, label }) => <Slider min={min} max={max} step={step} value={[value]} onValueChange={(x) => onChange(x[0])} aria-label={label} />
function Group({ title, children, onReset = null, dirty = false }) {
  return <section className="grid grid-cols-[minmax(0,1fr)] gap-3 border-t px-3 py-3 first:border-t-0">
    <div className="flex items-center justify-between"><h3 className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">{title}</h3>{onReset ? <button type="button" className={cn('text-[11px] text-muted-foreground hover:text-foreground', !dirty && 'invisible')} onClick={onReset}>Reset</button> : null}</div>
    {children}</section>
}
const px = (v, d) => v + 'px' + (v === d ? ' (default)' : '')

/* Everything the panel stores, as compact readable JSON with a version marker, so it can be pasted back and made the
   defaults. Only the experiment stores are included ('zuli.exp', 'zuli.avatars'); never the API key or saved data. */
export function settingsJson(x, av) {
  const pick = (v, d) => Object.fromEntries(Object.keys(d).map((k) => [k, v[k]]))
  const o = {
    zuliExperiments: 2,
    profilePictures: pick(av, AV_DEFAULTS),
    dimensions: { expTop: x.expTop, gutX: x.gutX, gutY: x.gutY, tileGap: x.tileGap, tilePad: x.tilePad },
    companyStatus: { stFormat: x.stFormat, stPos: x.stPos, stLists: x.stLists, stColour: x.stColour, stWeight: x.stWeight, stSize: x.stSize, stCase: x.stCase },
    officersFooter: x.offFoot,
    overviewButtons: { actions: x.actions, mapInMenu: x.mapInMenu },
  }
  /* Pretty-printed, but each group of plain values sits on one line. */
  return JSON.stringify(o, null, 2).replace(/\{[^{}]*\}/g, (m) => m.replace(/\s*\n\s*/g, ' ').replace(/\{ /, '{ ').replace(/ \}/, ' }'))
}
function readPos() { try { const p = JSON.parse(localStorage.getItem(POS) || 'null'); if (p && isFinite(p.x) && isFinite(p.y)) return p } catch { /* */ } return null }
/* Keep the whole panel inside the viewport: it used to allow
   dragging down until only the title bar showed (y up to innerHeight - 80). The panel now uses the space down to the bottom
   of the window and always keeps at least 560px of height (or the window height on small windows). */
const clamp = (p) => ({ x: Math.max(8, Math.min(window.innerWidth - 328, p.x)), y: Math.max(8, Math.min(window.innerHeight - 8 - Math.min(560, window.innerHeight - 16), p.y)) })

export function ExpPanel() {
  const open = useExpPanel()
  const x = useExp(), av = useAvatars()
  const [pos, setPos] = useState(() => readPos())
  const drag = useRef(null)
  const [copied, setCopied] = useState(false), [fallback, setFallback] = useState<string | null>(null)
  const ta = useRef<HTMLTextAreaElement>(null)
  const copy = async () => {
    const text = settingsJson(x, av)
    let ok = false
    try { await navigator.clipboard.writeText(text); ok = true } catch { ok = false }
    if (ok) { setFallback(null); setCopied(true); setTimeout(() => setCopied(false), 1800); return }
    setFallback(text); setTimeout(() => { ta.current?.focus(); ta.current?.select() }, 0)
  }
  useEffect(() => { if (!open) return; const k = (e) => { if (e.key === 'Escape' && document.activeElement && document.activeElement.closest('.z-exp-panel')) setExpPanel(false) }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) }, [open])
  useEffect(() => { const r = () => setPos((p) => (p ? clamp(p) : p)); window.addEventListener('resize', r); return () => window.removeEventListener('resize', r) }, [])
  if (!open) return null
  const p = clamp(pos || { x: window.innerWidth - 344, y: 64 })
  const down = (e) => {
    if (e.button !== 0 || e.target.closest('button')) return
    drag.current = { dx: e.clientX - p.x, dy: e.clientY - p.y }; e.currentTarget.setPointerCapture(e.pointerId); e.preventDefault()
  }
  const move = (e) => { if (drag.current) setPos(clamp({ x: e.clientX - drag.current.dx, y: e.clientY - drag.current.dy })) }
  const up = () => { if (!drag.current) return; drag.current = null; setPos((q) => { try { localStorage.setItem(POS, JSON.stringify(q)) } catch { /* */ } return q }) }
  const set = (k) => (v) => setExp({ [k]: typeof EXP_DEFAULTS[k] === 'number' ? +v : v })
  const dimsDirty = ['expTop', 'gutX', 'gutY', 'tileGap', 'tilePad'].some((k) => x[k] !== EXP_DEFAULTS[k])
  const resetDims = () => setExp({ expTop: EXP_DEFAULTS.expTop, gutX: EXP_DEFAULTS.gutX, gutY: EXP_DEFAULTS.gutY, tileGap: EXP_DEFAULTS.tileGap, tilePad: EXP_DEFAULTS.tilePad })
  const menuish = ['menu', 'split', 'more'].includes(x.actions)
  const all = expIsDefault(x) && isDefault(av)
  return <div role="dialog" aria-label="Experiments" className="z-exp-panel [&_[data-slot=slider-range]]:bg-(--z-accent) [&_[data-slot=slider-thumb]]:border-(--z-accent) rounded-md border bg-popover text-popover-foreground shadow-lg" style={{ left: p.x, top: p.y, maxHeight: 'calc(100vh - ' + (p.y + 8) + 'px)' }}>
    <div className="flex cursor-grab items-center gap-2 border-b px-3 py-2 select-none active:cursor-grabbing" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      <FlaskConical className="size-4 text-muted-foreground" /><span className="text-sm font-medium">Experiments</span><GripHorizontal className="size-4 text-muted-foreground/60" aria-hidden="true" />
      <span className="flex-1" /><Button variant="ghost" size="icon-sm" className="size-7" aria-label="Close experiments" onClick={() => setExpPanel(false)}><X /></Button>
    </div>
    <div className="z-exp-scroll min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain">
      <Group title="Profile pictures" onReset={() => setAvatars(null)} dirty={!isDefault(av)}>
        <div className="flex flex-wrap items-center gap-2">{['Nikolay Storonskiy', 'Vladyslav Yatsenko', 'Martin Gilbert', 'Caroline Britton'].map((n) => <Ini key={n} name={n} />)}<span className="mx-0.5 h-5 w-px bg-border" />{['Revolut Ltd', 'Tesco PLC', 'Monzo Bank Limited'].map((n) => <CoMark key={n} name={n} />)}</div>
        <Row label="People colours"><Sel value={av.colour} opts={COLOURS} onChange={(v) => setAvatars({ colour: v })} label="People colours" /></Row>
        {av.colour === 'custom' ? <Row label="Hue range" value={av.hueFrom + '° to ' + av.hueTo + '°'}><div className="h-2 rounded-sm" style={{ background: `linear-gradient(90deg, ${[0, .25, .5, .75, 1].map((t) => `oklch(.7 .14 ${Math.round(+av.hueFrom + (av.hueTo - av.hueFrom) * t)})`).join(', ')})` }} />
          <Sl label="Hue from" min={0} max={360} step={5} value={av.hueFrom} onChange={(v) => setAvatars({ hueFrom: v })} /><Sl label="Hue to" min={0} max={360} step={5} value={av.hueTo} onChange={(v) => setAvatars({ hueTo: v })} /></Row> : null}
        <div className="grid grid-cols-2 gap-3"><Row label="Initials"><Seg value={av.initials} opts={[['on', 'Show'], ['off', 'Icon']]} onChange={(v) => setAvatars({ initials: v })} label="Initials" /></Row>
          <Row label="Letters"><Seg value={av.letters} opts={[['1', '1'], ['2', '2']]} onChange={(v) => setAvatars({ letters: +v })} label="Letters" disabled={av.initials !== 'on'} /></Row></div>
        <Row label="Companies"><Sel value={av.company} opts={COMPANY} onChange={(v) => setAvatars({ company: v })} label="Company style" /></Row>
        <Row label="Background opacity" value={av.opacity + '%'}><Sl label="Background opacity" min={0} max={100} step={5} value={av.opacity} onChange={(v) => setAvatars({ opacity: v })} /></Row>
        <Row label="Size" value={av.size + '%'}><Sl label="Size" min={70} max={150} step={5} value={av.size} onChange={(v) => setAvatars({ size: v })} /></Row>
        <Row label="Shape"><Seg value={av.shape} opts={[['circle', 'Circle'], ['rounded', 'Rounded'], ['square', 'Square']]} onChange={(v) => setAvatars({ shape: v })} label="Shape" /></Row>
      </Group>
      <Group title="Overview buttons" onReset={() => setExp({ actions: EXP_DEFAULTS.actions, mapInMenu: EXP_DEFAULTS.mapInMenu })} dirty={x.actions !== EXP_DEFAULTS.actions || x.mapInMenu !== EXP_DEFAULTS.mapInMenu}>
        <Row label="Save, Alerts, Download report"><Sel value={x.actions} opts={ACTIONS} onChange={set('actions')} label="Action buttons" /></Row>
        <Row label="Map button"><Seg value={x.mapInMenu} opts={[['off', 'Next to address'], ['on', 'In the menu']]} onChange={set('mapInMenu')} label="Map button" /></Row>
        {x.mapInMenu === 'on' && !menuish ? <p className="text-[11px] text-muted-foreground">Only moves with the Actions dropdown, split button or “…” menu.</p> : null}
      </Group>
      <Group title="Dimensions" onReset={resetDims} dirty={dimsDirty}>
        <Row label="Expanded tile top gap" value={px(x.expTop, EXP_DEFAULTS.expTop)}><Sl label="Expanded tile top gap" min={0} max={48} value={x.expTop} onChange={set('expTop')} /></Row>
        <Row label="Gutter, left and right" value={px(x.gutX, EXP_DEFAULTS.gutX)}><Sl label="Gutter, left and right" min={8} max={64} value={x.gutX} onChange={set('gutX')} /></Row>
        <Row label="Gutter, top and bottom" value={px(x.gutY, EXP_DEFAULTS.gutY)}><Sl label="Gutter, top and bottom" min={8} max={64} value={x.gutY} onChange={set('gutY')} /></Row>
        <Row label="Gap between tiles" value={px(x.tileGap, EXP_DEFAULTS.tileGap)}><Sl label="Gap between tiles" min={4} max={32} value={x.tileGap} onChange={set('tileGap')} /></Row>
        <Row label="Padding inside tiles" value={px(x.tilePad, EXP_DEFAULTS.tilePad)}><Sl label="Padding inside tiles" min={8} max={32} value={x.tilePad} onChange={set('tilePad')} /></Row>
        <p className="text-[11px] text-muted-foreground">Top gap applies to the Officers, Filing history and Charges pages only.</p>
      </Group>
      <Group title="Status text" onReset={() => setExp(Object.fromEntries(ST_KEYS.map((k) => [k, EXP_DEFAULTS[k]])))} dirty={ST_KEYS.some((k) => x[k] !== EXP_DEFAULTS[k])}>
        <Row label="Colour"><Sel value={x.stColour} opts={ST_COLOUR} onChange={set('stColour')} label="Status colour" /></Row>
        <div className="grid grid-cols-2 gap-3"><Row label="Weight"><Sel value={x.stWeight} opts={ST_WEIGHT} onChange={set('stWeight')} label="Status weight" /></Row>
          <Row label="Size"><Sel value={x.stSize} opts={ST_SIZE} onChange={set('stSize')} label="Status size" /></Row></div>
        <Row label="Letter case"><Sel value={x.stCase} opts={ST_CASE} onChange={set('stCase')} label="Status letter case" /></Row>
        <Row label="Format"><Sel value={x.stFormat} opts={ST_FORMAT} onChange={set('stFormat')} label="Status format" /></Row>
        <Row label="Position"><Sel value={x.stPos} opts={ST_POS} onChange={set('stPos')} label="Status position" /></Row>
        <Row label="Also in lists (search, saved, appointments)"><Seg value={x.stLists} opts={[['off', 'Overview only'], ['on', 'Everywhere']]} onChange={set('stLists')} label="Also in lists" /></Row>
        <div className="grid gap-1 rounded-md border p-2 text-xs">{ST_EXAMPLES.map(([l, c, n, who]) => <a key={n} href={'#/company/' + n} className="flex min-w-0 items-center justify-between gap-2 rounded-sm px-1 py-0.5 hover:bg-muted"><St label={l} colour={c} head /><span className="min-w-0 truncate text-muted-foreground">{who} · {n}</span></a>)}</div>
      </Group>
      <Group title="Officers tile footer" onReset={() => setExp({ offFoot: EXP_DEFAULTS.offFoot })} dirty={x.offFoot !== EXP_DEFAULTS.offFoot}>
        <Row label="“View 4 more current and 5 former”"><Sel value={x.offFoot} opts={FOOT} onChange={set('offFoot')} label="Officers footer" /></Row>
      </Group>
    </div>
    {fallback != null ? <div className="grid gap-1.5 border-t px-3 py-2"><span className="text-[11px] text-muted-foreground">Copying was blocked by the browser. The settings are selected below; press Cmd/Ctrl+C.</span>
      <textarea ref={ta} readOnly value={fallback} rows={5} className="w-full resize-none rounded-md border bg-muted/40 p-2 font-mono text-[11px]" onFocus={(e) => e.currentTarget.select()} /></div> : null}
    <div className="flex items-center justify-between gap-2 border-t px-3 py-2"><Button variant="outline" size="sm" onClick={copy} aria-live="polite">{copied ? <Check /> : <Copy />}{copied ? 'Copied' : 'Copy settings'}</Button>
      <Button variant="outline" size="sm" disabled={all} onClick={() => { setExp(null); setAvatars(null); note('Experiments reset to default') }}><RotateCcw />Reset all to default</Button></div>
  </div>
}
