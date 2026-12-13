// @ts-nocheck
import { Fragment, useState } from 'react'
import { ChevronLeft, ChevronRight, ChevronDown, Check, Ellipsis, FileDown, Bookmark, Bell, MapPin, CalendarClock, UsersRound, ChartPie, Landmark, ArrowLeftRight, ChartColumn, FileText, Building2, ShieldAlert, Network } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart'
import { Charts } from '@/lib/legacy'
import { U } from '@/lib/router'
import { isSaved, saved, savedKey, toggleSaved, restoreSaved } from '@/lib/store'
import { note } from '@/lib/toast'
import { go } from '@/lib/router'
import { useLoad } from '@/lib/hooks'
import { useTweaks } from '@/lib/tweaks'
import { SIM, connected } from '@/lib/data'
import { Hold, Cp, FilingTable, IdLabel, Mark, Ini, CoMark, MoreLink, Muted, Note, OpenBtn, Rows, Section, St } from './bits'
import { cn } from '@/lib/utils'
import { MapButton, MapView } from './map'
import { ReportButton, useReport } from './report'
import { FitList } from './fit'
import { useExp } from '@/lib/exp'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { ChangeRow, events, kpis } from './board'

const cpd = (v) => (/^\d/.test(v || '') ? <Cp v={v} /> : v)
const BASE = import.meta.env.BASE_URL
const Dot = () => <span className="text-muted-foreground/60" aria-hidden="true">·</span>
const metaLine = (xs) => xs.filter(Boolean).flatMap((m, i) => (i ? [<Dot key={'d' + i} />, <span key={i}>{m}</span>] : [<span key={i}>{m}</span>]))

/* Save (bookmark, filled when saved) + Alerts placeholder + Download report (company pages). Same storage as /pson/zuli.
   The experiments panel (lib/exp.ts `actions`) can swap the row for a dropdown, split button, icon row or "…" menu;
   'separate' is the live look. `map` (company pages) lets the menu variants carry the Map toggle when `mapInMenu` is on. */
function useSave(entry) {
  const [on, setOn] = useState(isSaved(savedKey(entry)))
  const click = () => {
    const k = savedKey(entry), before = saved().find((x) => savedKey(x) === k)
    const now = toggleSaved(entry); setOn(now)
    if (now) note('Saved ' + entry.name, { kind: 'success', action: { label: 'View saved', onClick: () => go('#/saved') } })
    else note('Removed from saved', { description: entry.name, action: { label: 'Undo', onClick: () => { restoreSaved(before); setOn(true) } } })
  }
  return { on, click }
}
const MENU = 'w-56 duration-150'
export function SaveBtns({ entry, report = '', map = null }: any) {
  const x = useExp(), { on, click } = useSave(entry), rep = useReport(report || '')
  const menuish = ['menu', 'split', 'more'].includes(x.actions), mapItem = map && menuish && x.mapInMenu === 'on'
  const saveIcon = <Bookmark className={on ? 'fill-current' : ''} />
  const alerts = <Tooltip><TooltipTrigger asChild><Button variant="outline" size="icon" aria-disabled="true" aria-label="Alerts (coming soon)" className="text-muted-foreground"><Bell /></Button></TooltipTrigger><TooltipContent>Alerts coming soon</TooltipContent></Tooltip>
  /* Menu items shared by the dropdown variants. */
  const items = (withSave) => <>
    {withSave ? <DropdownMenuItem onSelect={click}>{saveIcon}{on ? 'Saved' : 'Save'}{on ? <Check className="ml-auto" /> : null}</DropdownMenuItem> : null}
    {report ? <DropdownMenuItem disabled={rep.busy} onSelect={rep.go}><FileDown />{rep.busy ? 'Building report…' : 'Download report'}</DropdownMenuItem> : null}
    {mapItem ? <DropdownMenuItem onSelect={() => map.onToggle(!map.open)}><MapPin />{map.open ? 'Hide map' : 'Show map'}</DropdownMenuItem> : null}
    {withSave || report || mapItem ? <DropdownMenuSeparator /> : null}
    <DropdownMenuItem disabled><Bell />Alerts<span className="ml-auto text-xs text-muted-foreground">Coming soon</span></DropdownMenuItem>
  </>
  if (x.actions === 'menu') return <div className="flex shrink-0 gap-2"><DropdownMenu modal={false}><DropdownMenuTrigger asChild><Button variant="outline" className="data-[state=open]:bg-muted">Actions<ChevronDown className="transition-transform duration-150 [[data-state=open]>&]:rotate-180" /></Button></DropdownMenuTrigger>
    <DropdownMenuContent align="end" className={MENU}>{items(true)}</DropdownMenuContent></DropdownMenu></div>
  if (x.actions === 'split') return <div className="flex shrink-0"><Button variant="outline" aria-pressed={on} onClick={click} className="rounded-r-none">{saveIcon}{on ? 'Saved' : 'Save'}</Button>
    <DropdownMenu modal={false}><DropdownMenuTrigger asChild><Button variant="outline" size="icon" aria-label="More actions" className="-ml-px rounded-l-none data-[state=open]:bg-muted"><ChevronDown className="transition-transform duration-150 [[data-state=open]>&]:rotate-180" /></Button></DropdownMenuTrigger>
      <DropdownMenuContent align="end" className={MENU}>{items(false)}</DropdownMenuContent></DropdownMenu></div>
  if (x.actions === 'more') return <div className="flex shrink-0 gap-2"><Button variant="outline" aria-pressed={on} onClick={click}>{saveIcon}{on ? 'Saved' : 'Save'}</Button>
    <DropdownMenu modal={false}><DropdownMenuTrigger asChild><Button variant="outline" size="icon" aria-label="More actions" className="data-[state=open]:bg-muted"><Ellipsis /></Button></DropdownMenuTrigger>
      <DropdownMenuContent align="end" className={MENU}>{items(false)}</DropdownMenuContent></DropdownMenu></div>
  if (x.actions === 'icons') {
    const tip = (label, el) => <Tooltip><TooltipTrigger asChild>{el}</TooltipTrigger><TooltipContent>{label}</TooltipContent></Tooltip>
    return <div className="flex shrink-0 gap-2">
      {report ? tip(rep.busy ? 'Building report…' : 'Download report (PDF)', <Button variant="outline" size="icon" aria-label="Download report" disabled={rep.busy} onClick={rep.go}><FileDown /></Button>) : null}
      {tip(on ? 'Saved' : 'Save', <Button variant="outline" size="icon" aria-pressed={on} aria-label={on ? 'Saved' : 'Save'} onClick={click}>{saveIcon}</Button>)}
      {alerts}</div>
  }
  return <div className="flex shrink-0 flex-wrap gap-2">
    {report ? <ReportButton number={report} /> : null}
    {/* Option 1 (t432u, 8 Dec 2026): always the plain outline (white) button, like Download report; saved = filled bookmark. */}
    <Button variant="outline" aria-pressed={on} onClick={click}>{saveIcon}{on ? 'Saved' : 'Save'}</Button>
    {alerts}
  </div>
}

/* Registered-office nation: the country flag (England/Scotland/Wales; Northern Ireland as text), name in the tooltip.
   SVGs from flag-icons (MIT). */
export const Flag = ({ f, title = '', small = false }: any) => <img src={BASE + 'flags/' + f + '.svg'} alt="" title={title || undefined} className={cn('z-flag', small && 'z-flag-s')} loading="lazy" />
export function Nation({ n, labelMode = 'flag' }: any) {
  if (!n) return null
  const name = n.flag ? n.name : n.text, title = 'Registered in ' + name + (n.uk ? ', United Kingdom' : '')
  if (!n.flag) return <span>{n.reg ? name : 'Registered office: ' + name}</span>
  return <span className="inline-flex items-center gap-1.5" title={title}><Flag f={n.flag} title={labelMode === 'flag' ? title : ''} />{labelMode === 'flag' ? <span className="sr-only">{name}</span> : name}</span>
}
const sicHref = (code, vm) => {
  const pc = (/^([A-Z]{1,2}\d[A-Z\d]?)\s*\d[A-Z]{2}$/.exec(String(vm.address.postcode || '').toUpperCase().trim()) || [])[1] || ''
  const p = new URLSearchParams({ mode: 'advanced', sic: code, status: 'active' })
  if (pc || vm.address.town) p.set('near', pc || vm.address.town)
  if (vm.address.town && pc) p.set('neartown', vm.address.town)
  return '#/search?' + p.toString()
}

/* Overview header card: status as bold coloured text, name, meta, then the address line "(MapPin) Map, address, flag",
   SIC buttons, Save and the report button. The map opens inline under the overview. */
export function CompanyHeader({ vm, nat }: any) {
  const [map, setMap] = useState(false)
  const x = useExp()
  /* Map in the actions menu (experiment): only with the dropdown variants; otherwise it stays on the address line. */
  const mapInMenu = x.mapInMenu === 'on' && ['menu', 'split', 'more'].includes(x.actions) && !!vm.address.postcode
  const status = <><St head label={vm.status.label} colour={vm.status.colour} />{vm.status.detail ? <St head label={vm.status.detail} colour={vm.status.detailColour} /> : null}</>
  const tone = vm.verdict.some((v) => v.tone === 'bad') ? 'bad' : vm.verdict.some((v) => v.tone === 'warn') ? 'warn' : ''
  /* Reserve the flag's width while the nation lookup runs so nothing shifts when it arrives. */
  const natEl = nat ? <Nation n={nat} /> : vm.address.postcode ? <span className="inline-block h-4 w-6" aria-hidden="true" /> : null
  return <Card><CardContent className="grid gap-4">
    {/* Mobile (< sm): the metadata line and address span the full card width under the top row (status + name | Save),
        and the incorporation date with its dot is hidden there (Will, 13 Dec 2026). From sm up the grid reproduces the
        previous flex row exactly: text column, gap-4, buttons. */}
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 gap-y-2">
      <div className="grid min-w-0 gap-2">
        {x.stPos === 'above' ? <div className="flex flex-wrap items-center gap-3 text-sm">{status}</div> : null}
        {x.stPos === 'after' ? <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1"><h1 className="text-2xl font-semibold tracking-tight [overflow-wrap:anywhere] sm:text-3xl"><Cp v={vm.name} /></h1><span className="flex items-baseline gap-3 text-sm">{status}</span></div>
          : <h1 className="text-2xl font-semibold tracking-tight [overflow-wrap:anywhere] sm:text-3xl"><Cp v={vm.name} /></h1>}
      </div>
      <div className="col-start-2 row-start-1"><SaveBtns entry={{ kind: 'company', number: vm.number, name: vm.name, status: vm.status.label, st: vm.status.code, colour: vm.status.colour, town: vm.address.town || '' }} report={vm.number} map={vm.address.postcode ? { open: map, onToggle: setMap } : null} /></div>
        <div className="col-span-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground sm:col-start-1 sm:col-span-1">{(() => { const items = [x.stPos === 'meta' ? <span key="s" className="inline-flex gap-2">{status}</span> : null, <Cp key="t" v={vm.type.label} />, vm.type.subtype, vm.number && <>No. <Cp v={vm.number} /></>].filter(Boolean); const inc = vm.createdText && <>Incorporated <Cp v={vm.createdText} /></>; const rest = [vm.ceasedText && <>Ceased <Cp v={vm.ceasedText} /></>].filter(Boolean)
          const out = items.map((m, i) => i ? <span key={i} className="inline-flex items-center gap-x-2 sm:contents"><Dot /><span>{m}</span></span> : <span key={i}>{m}</span>) /* each · stays with the item after it when the line wraps */
          if (inc) out.push(<span key="inc" className="hidden items-center gap-x-2 sm:inline-flex">{items.length ? <Dot /> : null}<span>{inc}</span></span>)
          rest.forEach((r, i) => { if (items.length || inc) out.push(<Dot key={'rd' + i} />); out.push(<span key={'r' + i}>{r}</span>) })
          return out })()}</div>
        {/* Address line: the 24px Map button and a 24px line-height, so the button sits dead centre on the first line;
            the flag rides inline at the end of the text in its own 24px box. */}
        {vm.address.oneLine ? <div className="col-span-2 flex items-start gap-2 text-sm leading-6 sm:col-start-1 sm:col-span-1">
          {/* t434u: no pin icon any more. The Map button shows only when the Map-in-menu experiment is off. */}
          {vm.address.postcode && !mapInMenu ? <MapButton open={map} onToggle={setMap} className="shrink-0" /> : null}
          <span className="min-w-0"><Cp v={vm.address.oneLine} />
            {natEl ? <span className="ml-2 inline-flex h-6 items-center gap-1.5 whitespace-nowrap align-top">{natEl}</span> : null}</span></div> : null}
        {vm.otherRegister ? <div className="col-span-2 sm:col-start-1 sm:col-span-1"><Muted>Also registered with the <a className="underline underline-offset-4" href={vm.otherRegister.url} target="_blank" rel="noopener">{vm.otherRegister.body}</a>.</Muted></div> : null}
    </div>
    {map ? <div className="z-in"><MapView address={vm.address.oneLine} /></div> : null}
    {vm.sic.length ? <div className="flex flex-wrap gap-2">{vm.sic.map((s) => <Tooltip key={s.code}><TooltipTrigger asChild><Button variant="outline" size="sm" className="h-auto min-h-8 max-w-full justify-start py-1 text-left whitespace-normal" asChild><a href={sicHref(s.code, vm)}><span className="font-mono text-xs text-muted-foreground">{s.code}</span><span>{s.desc}</span></a></Button></TooltipTrigger><TooltipContent>Find active companies with SIC {s.code}</TooltipContent></Tooltip>)}</div> : null}
    {vm.verdict.length ? <div className={cn('rounded-lg border px-3 py-2 text-sm', tone === 'bad' ? 'border-destructive/30 text-destructive' : tone === 'warn' ? 'border-amber-500/40 text-amber-800 dark:text-amber-300' : 'text-muted-foreground')}><span className="font-semibold">Heads up: </span>{vm.verdict.map((v) => v.text).join(' · ')}</div> : null}
    {vm.flags.length ? <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">{vm.flags.map((f) => <span key={f.label} className={cn('font-semibold', f.tone === 'bad' ? 'text-destructive' : f.tone === 'warn' ? 'text-amber-700 dark:text-amber-400' : 'text-muted-foreground')}>{f.label}</span>)}</div> : null}
  </CardContent></Card>
}

export function PersonHeader({ name, meta, extra, entry, corporate }) {
  return <Card><CardContent className="flex flex-row items-start justify-between gap-4">
    <div className="flex min-w-0 flex-1 items-start gap-4"><Mark kind={corporate ? 'company' : 'person'} name={name} className="size-12 text-base [&_svg]:size-5" />
      <div className="grid min-w-0 gap-1.5">{extra ? <div className="text-sm">{extra}</div> : null}<h1 className="text-2xl font-semibold tracking-tight [overflow-wrap:anywhere] sm:text-3xl"><Cp v={name} /></h1>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">{metaLine(meta)}</div></div></div>
    <SaveBtns entry={entry} /></CardContent></Card>
}

const Dl = ({ rows }) => <dl className="z-dl">{rows.filter((r) => r[1]).map(([k, v]) => <Fragment key={k}><dt>{k}</dt><dd>{v}</dd></Fragment>)}</dl>
export { Dl }

export function Deadlines({ vm }) {
  const a = vm.accounts, c = vm.confirmation
  const dl = [['Year end', a.refDate], ['Last accounts', a.lastMadeUp || a.lastType ? <>{a.lastMadeUp ? <Cp v={a.lastMadeUp} /> : null}{a.lastMadeUp && a.lastType ? ' · ' : ''}{a.lastType}</> : ''], ['Last period', a.lastPeriod], ['Next period', a.nextPeriod], ['Last confirmation', c.last ? <Cp v={c.last} /> : '']]
  return <Section icon={CalendarClock} title="Deadlines" desc="Accounts and confirmation statement">
    {vm.deadlines.length ? <div className="grid gap-4">{vm.deadlines.map((d) => { const pct = d.days < 0 ? 100 : Math.max(4, Math.min(100, 100 - (d.days / 365) * 100)); return <div key={d.label} className="grid gap-1.5">
      <div className="flex items-baseline justify-between gap-2 text-sm"><span className="font-medium">{d.label}</span><span className="tabular-nums"><Cp v={d.dueText} /></span></div>
      <div className="h-1.5 overflow-hidden rounded-full bg-muted"><div className={cn('h-full rounded-full', d.tone === 'bad' ? 'bg-destructive' : d.tone === 'warn' ? 'bg-amber-500' : 'bg-[var(--z-accent)]')} style={{ width: pct + '%' }} /></div>
      <div className="flex justify-between gap-2 text-xs text-muted-foreground"><span>{d.note}</span><span className={cn('font-medium', d.tone === 'bad' ? 'text-destructive' : d.tone === 'warn' ? 'text-amber-700 dark:text-amber-400' : '')}>{d.relText}</span></div></div> })}</div>
      : <Muted>{vm.status.active ? 'No filing deadlines on record.' : 'No deadlines: the company is ' + vm.status.label.toLowerCase() + '.'}</Muted>}
    <Separator className="my-1" /><Dl rows={dl} />
  </Section>
}

function PersonRow({ p, vm }) {
  const ap = p.appointmentsLink && vm.appointments[p.appointmentsLink]
  const other = ap ? ap.items.filter((x) => x.number !== vm.number) : []
  const total = ap && ap.total > ap.items.length ? ap.total - 1 : other.length
  const dq = vm.disq && p.personNumber && vm.disq[p.personNumber]
  return <div className="flex items-center gap-3 py-2.5">{p.corporate ? <CoMark name={p.name} /> : <Ini name={p.name} />}
    <div className="grid min-w-0 flex-1 gap-0.5"><div className="flex flex-wrap items-center gap-x-2 text-sm font-medium">{p.officerId ? <a className="truncate hover:underline" href={U.person(p.officerId, p.name)}>{p.name}</a> : <span className="truncate">{p.name}</span>}<IdLabel x={p.idState} />{dq ? <a className="text-xs font-semibold text-destructive" href={U.person(p.officerId, p.name)}>Disqualified director</a> : null}</div>
      <div className="text-xs text-muted-foreground">{p.roleLabel}{p.resigned ? <> · resigned {cpd(p.resigned)}</> : p.appointed ? <> · since {cpd(p.appointed)}</> : null}{p.tenureYears != null && !p.resigned ? ` (${p.tenureYears}y)` : ''}</div></div>
    {other.length && p.officerId ? <Button variant="ghost" size="sm" className="hidden text-muted-foreground sm:inline-flex" asChild><a href={U.person(p.officerId, p.name)}>{total} other</a></Button> : null}
  </div>
}
export function People({ vm, limit = 6 }) {
  const of = vm.officers, w = vm.officerWord || { many: 'Officers' }, act = of.active
  /* Footer wording (t434u): "View 4 more current and 5 former", "View 3 more current", "View 2 former". The count of
     current officers still to see depends on how many rows fit in the tile (FitList), hence a function of k. */
  const former = of.counts.resigned || 0
  const moreText = (k) => [act.length > k && `${act.length - k} more current`, former && `${former} former`].filter(Boolean).join(' and ')
  /* Footer style is an experiment (lib/exp.ts offFoot); 'accent' is the default (was the old --primary blue). */
  const ft = useExp().offFoot, total = of.counts.active + former, href = U.officers(vm.number, 'table')
  const footer = (k) => { const more = moreText(k); return !more || ft === 'hidden' || ft === 'header' ? null
    : ft === 'button' ? <Button variant="outline" size="sm" className="w-fit" asChild><a href={href}>View all {total} {(total === 1 ? w.one || 'officer' : w.many).toLowerCase()}<ChevronRight /></a></Button>
    : <MoreLink href={href} tone={ft}>View {more}</MoreLink> }
  return <Section icon={UsersRound} title={w.many} desc={of.counts.active + ' active' + (former ? ' · ' + former + ' former' : '')} action={<OpenBtn href={href} label="Open the full officers list" />}>
    {act.length ? <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">{Object.entries(of.roleCounts).map(([k, v]: any) => <span key={k}><b className="font-semibold text-foreground">{v}</b> {k.toLowerCase()}{v > 1 ? 's' : ''}</span>)}
      {of.medianAge ? <span>Median age <b className="font-semibold text-foreground">{of.medianAge}</b></span> : null}{of.nationalities[0] ? <span>{of.nationalities.slice(0, 2).map((n) => n.name).join(', ')}</span> : null}{of.verifiedCount ? <span>ID verified <b className="font-semibold text-foreground">{of.verifiedCount}/{of.active.length}</b></span> : null}</div> : null}
    {act.length ? <FitList items={act} n={limit} render={(p, i) => <PersonRow key={i} p={p} vm={vm} />} footer={footer} /> : <><Muted>No current {w.many.toLowerCase()}.</Muted>{footer(0)}</>}
  </Section>
}

const pscName = (p) => (p.ukCompany ? <a className="hover:underline" href={U.company(p.ukCompany, p.name)}>{p.name}</a> : p.pscId && !p.secure ? <a className="hover:underline" href={U.psc(p.pscId, p.name)}>{p.name}</a> : p.name)
export function Ownership({ vm, wide = false }: any) {
  const w = vm.ownership
  const empty = !w.current.length && !w.ceased.length && !w.notes.length
  return <Section icon={ChartPie} title="Ownership" desc={[w.current.length ? w.current.length + ' PSC' + (w.current.length === 1 ? '' : 's') : 'No current PSCs', w.counts.ceased ? w.counts.ceased + ' ceased' : ''].filter(Boolean).join(' · ')}>
    {w.current.length ? <div className={wide ? 'z-psc-grid c2' : 'grid gap-4'}>{w.current.map((p, i) => <div className="flex gap-3" key={i}><Mark kind={p.corporate ? 'company' : 'person'} name={p.name} /><div className="grid min-w-0 gap-0.5 text-sm">
      <div className="flex flex-wrap items-baseline gap-x-2"><span className="font-medium">{pscName(p)}</span><IdLabel x={p.idState} kind="psc" /><span className="text-muted-foreground">{p.role}</span>{p.notified ? <span className="text-xs text-muted-foreground">since {p.notified}</span> : null}</div>
      {p.controls.map((c) => <div className="text-xs text-muted-foreground" key={c}>{c}</div>)}{p.sanctioned ? <div className="text-xs font-semibold text-destructive">On a sanctions list</div> : null}</div></div>)}</div> : null}
    {w.notes.map((t) => <Muted key={t}>{t}</Muted>)}
    {empty ? <Muted>No people with significant control on record for this company.</Muted> : null}
    {w.ceased.length ? <><Separator /><div className="text-xs font-medium text-muted-foreground">Former PSCs ({w.ceased.length})</div><div className="grid gap-2">{w.ceased.map((p, i) => <div key={i} className="flex flex-wrap items-baseline gap-x-2 text-sm"><span className="font-medium">{pscName(p)}</span><span className="text-xs text-muted-foreground">{p.notified} – {p.ceased}</span></div>)}</div></> : null}
  </Section>
}

/* Charges tile: always shown (Will, consultation 3). Neutral wording (consultation 4): no warning colours, the summary
   says plainly what's outstanding and what's been satisfied. ↗ opens the full Charges page. */
const monthYear = (iso) => (iso ? new Date(iso + 'T00:00:00Z').toLocaleDateString('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' }) : '')
export function chargesSummary(c) {
  if (!c.available || !c.total) return 'None registered'
  const out = c.outstanding, sat = c.satisfied
  if (!out) return `All ${c.total} charge${c.total === 1 ? '' : 's'} satisfied` + (c.complete && c.lastSatisfiedIso ? ', latest ' + monthYear(c.lastSatisfiedIso) : '')
  return `${out} outstanding` + (sat ? ` · ${sat} satisfied` : '')
}
export function Charges({ vm, limit = 3 }: any) {
  const c = vm.charges, open = U.charges(vm.number)
  if (!c.available || !c.total) return <Section icon={Landmark} title="Charges" desc="None registered"><Muted>No charges registered against this company. A charge is security a lender takes over company assets, like a mortgage or debenture; none has been filed here.</Muted></Section>
  const lenders = c.lenders.slice(0, 3)
  return <Section icon={Landmark} title="Charges" desc={chargesSummary(c)} action={<OpenBtn href={open} label="Open all charges" />}>
    {lenders.length ? <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground"><span>Held by</span>{lenders.map((l) => <span key={l.name}>{l.name} <b className="font-semibold text-foreground">{l.n}</b></span>)}</div> : null}
    <FitList items={c.items} n={limit} footer={(k) => (c.total > k ? <MoreLink href={open}>View all {c.total} charge{c.total === 1 ? '' : 's'}</MoreLink> : null)} render={(x, i) => { const d = [x.description, x.secured].find((t) => t && !/^n\/?a\.?$/i.test(t.trim())); return <div key={i} className="grid gap-1 py-2.5 text-sm">
      <div className="flex justify-between gap-3"><span className="font-medium">{x.entitled.join(', ') || x.title}{x.moreEntitled ? ' and others' : ''}</span><span className={cn('shrink-0 text-xs font-semibold', x.outstanding ? 'text-foreground' : 'text-muted-foreground')}>{x.statusLabel}</span></div>
      <div className="text-xs text-muted-foreground">{x.title} · created {x.created}{x.code ? <> · <span className="font-mono">{x.code}</span></> : null}{x.satisfied ? ' · satisfied ' + x.satisfied : ''}</div>
      {x.features.length ? <div className="text-xs text-muted-foreground">{x.features.join(' · ')}</div> : null}
      {d ? <div className="line-clamp-2 text-xs text-muted-foreground">{d}</div> : null}</div> }} />
  </Section>
}

/* Officer changes tile (was Board): just the latest appointments and resignations, paired with Charges. The board-size
   graph is gone from here and from the Officers page (consultation 4). ↗ opens the Officers page on Changes. */
export function Board({ vm, n = 6 }: any) {
  const all = vm.officers.all || [], ev = events(all)
  const k = kpis(all)
  const open = U.officers(vm.number, 'changes')
  return <Section icon={ArrowLeftRight} title="Officer changes" desc={`${k.inPost} in post · ${ev.length} change${ev.length === 1 ? '' : 's'} on record`} action={<OpenBtn href={open} label="Open officer changes" />}>
    {ev.length ? <FitList items={ev} n={n} tag="ul" render={(e, i) => <ChangeRow key={i} e={e} compact />} footer={(k, t) => (t > k ? <MoreLink href={open}>View all {t} change{t === 1 ? '' : 's'}</MoreLink> : null)} /> : <Muted>No dated appointments or resignations on record.</Muted>}
  </Section>
}

export function Insolvency({ vm }) {
  const i = vm.insolvency
  return <Section icon={ShieldAlert} title="Insolvency" desc={i.cases.length + ' case' + (i.cases.length === 1 ? '' : 's')}>{i.cases.map((c, k) => <div className="grid gap-2" key={k}>
    <div className="font-medium">{c.type}{c.number ? <span className="ml-2 text-sm font-normal text-muted-foreground">case {c.number}</span> : null}</div>
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">{c.dates.map((d) => <span key={d.label} className="text-muted-foreground">{d.label} <b className="font-medium text-foreground">{d.date}</b></span>)}</div>
    {c.practitioners.map((p, j) => <div className="text-sm" key={j}><span className="font-medium">{p.name}</span> <span className="text-muted-foreground">{p.role}{p.appointed ? ' · appointed ' + p.appointed : ''}{p.ceased ? ' · ceased ' + p.ceased : ''}</span><div className="text-xs text-muted-foreground">{p.address}</div></div>)}
    {c.notes.map((n) => <Note key={n}>{n}</Note>)}</div>)}</Section>
}

export function Filings({ vm }) {
  const f = vm.filings
  const [pg, setPg] = useState(0)
  if (!f.items.length) return <Section icon={FileText} title="Filing history"><Muted>No filings on record.</Muted></Section>
  const per = 8, pages = Math.ceil(f.items.length / per), p = Math.min(pg, pages - 1)
  const pager = pages > 1 ? <span className="flex items-center gap-1"><span className="mr-1 text-xs tabular-nums text-muted-foreground">{p * per + 1}–{Math.min(f.items.length, (p + 1) * per)} of {f.items.length}</span><Button variant="outline" size="icon-xs" disabled={p === 0} onClick={() => setPg(p - 1)} aria-label="Newer filings"><ChevronLeft /></Button><Button variant="outline" size="icon-xs" disabled={p >= pages - 1} onClick={() => setPg(p + 1)} aria-label="Older filings"><ChevronRight /></Button></span> : null
  return <Section icon={FileText} title="Filing history" desc={f.total.toLocaleString('en-GB') + ' filings'} action={<OpenBtn href={U.filings(vm.number)} label="Open the full filing history" />} footer={<div className="grid w-full grid-cols-[1fr_auto_1fr] items-center gap-2"><span aria-hidden="true" /><MoreLink href={U.filings(vm.number)}>View all {f.total.toLocaleString('en-GB')} filing{f.total === 1 ? '' : 's'}</MoreLink><span className="justify-self-end">{pager}</span></div>}>
    <Hold k={p}><div key={p} className="z-in"><FilingTable items={f.items.slice(p * per, (p + 1) * per)} /></div></Hold>
  </Section>
}

const shortDate = (s) => new Date(s + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
const PAL = {
  theme: ['var(--chart-1)', 'var(--chart-2)'],
  shades: ['var(--primary)', 'color-mix(in oklab, var(--primary) 35%, var(--background))'],
  mono: ['var(--foreground)', 'color-mix(in oklab, var(--foreground) 30%, var(--background))'],
  stock: ['oklch(0.646 0.222 41.116)', 'oklch(0.6 0.118 184.704)'],
}
const cfgFor = (p) => { const c = PAL[p] || PAL.theme; return { a: { label: 'Appointed', color: c[0] }, r: { label: 'Resigned', color: c[1] } } }
/* Board activity / appointments by year: shadcn Chart (recharts) from the unchanged charts.js analysis. */
export function History({ items, o }) {
  const [tw] = useTweaks()
  const m = Charts.analyse(items, o)
  const title = o.kind === 'company' ? 'Board activity' : m.eligible ? 'Appointments by year' : 'Appointment history'
  const action = o.open ? <OpenBtn href={o.open.href} label={o.open.label} /> : null
  if (!m.eligible) {
    let text
    if (m.reason === 'unavailable') text = 'History unavailable.'
    else if (m.reason === 'partial') text = `History not fully loaded${o.loaded != null && o.total != null ? ': ' + o.loaded + ' of ' + o.total + ' records' : ''}.`
    else if (m.reason === 'dates') text = 'Some appointment dates are incomplete or need review. See the individual records for details.'
    else {
      const noun = o.kind === 'company' ? 'directorship' : 'appointment'
      text = m.total + ' recorded ' + noun + (m.total === 1 ? '' : 's')
      const unique = [...new Set(m.exactDates)]
      if (m.exactDates.length === m.total && unique.length === 1) text += (m.total === 1 ? ', beginning on ' : ', all beginning on ') + shortDate(unique[0] as string)
      else if (!m.events.length) text += '; no dated changes since ' + m.from.slice(0, 4)
      else text += '; ' + m.events.length + ' dated change' + (m.events.length === 1 ? '' : 's') + ' across ' + m.eventYears + ' year' + (m.eventYears === 1 ? '' : 's')
      text += '.'
    }
    return <Section icon={ChartColumn} title={title} action={action}><Muted>{text}</Muted></Section>
  }
  const rows = m.rows, sumA = rows.reduce((a, r) => a + r.a, 0), sumR = rows.reduce((a, r) => a + r.r, 0)
  const data = rows.map((r) => ({ y: String(r.y), a: r.a, r: r.r, n: r.n }))
  const kpi = (l, n) => <div className="grid gap-0.5" key={l}><span className="text-xs text-muted-foreground">{l}</span><span className="text-xl font-semibold tabular-nums">{n}</span></div>
  return <Section icon={ChartColumn} title={title} desc={rows[0].y + ' – ' + shortDate(m.today)} action={action}>
    <div className="flex flex-wrap gap-x-8 gap-y-2">{m.stockSafe ? kpi(o.kind === 'company' ? 'In post now' : 'Roles held now', rows[rows.length - 1].n) : null}{kpi('Appointed since ' + rows[0].y, sumA)}{kpi('Resigned since ' + rows[0].y, sumR)}</div>
    <ChartContainer config={cfgFor(tw.chartPal)} className="aspect-auto h-[200px] w-full" role="img" aria-label={rows.map((r) => `${r.y}: ${r.a} appointed, ${r.r} resigned`).join('; ')}>
      <BarChart data={data} margin={{ left: -20, right: 4, top: 4 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="y" tickLine={false} axisLine={false} tickMargin={8} minTickGap={8} />
        <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={40} />
        <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
        <ChartLegend content={<ChartLegendContent />} />
        <Bar isAnimationActive={false} dataKey="a" fill="var(--color-a)" radius={tw.chart === 'stacked' ? [0, 0, 0, 0] : +tw.barRadius} stackId={tw.chart === 'stacked' ? 's' : undefined} />
        <Bar isAnimationActive={false} dataKey="r" fill="var(--color-r)" radius={tw.chart === 'stacked' ? [+tw.barRadius, +tw.barRadius, 0, 0] : +tw.barRadius} stackId={tw.chart === 'stacked' ? 's' : undefined} />
      </BarChart>
    </ChartContainer>
  </Section>
}

const SimRows = ({ items }) => <div className="divide-y">{items.map((x) => <div key={x.number} className="flex items-center gap-3 py-2"><CoMark className="size-7" name={x.name} /><div className="grid min-w-0 flex-1"><a className="truncate text-sm font-medium hover:underline" href={U.company(x.number, x.name)}>{x.name}</a><span className="truncate text-xs text-muted-foreground">{[x.town, x.postcode, x.generic ? 'general activity code' : ''].filter(Boolean).join(' · ')}</span></div><span className="hidden text-xs tabular-nums text-muted-foreground sm:inline">{x.ageYears != null ? x.ageYears + 'y' : ''}</span><span className="font-mono text-xs text-muted-foreground">{x.number}</span></div>)}</div>
function SimBody({ k, vm }) {
  const [prog, setProg] = useState('')
  const s = useLoad(() => (k === 'connected' ? connected(vm, setProg) : SIM[k](vm)), [k, vm.number])
  if (s.loading) return <div className="grid gap-2"><Note>{prog || 'Loading…'}</Note><Rows n={4} /></div>
  if (s.err) return <Muted className="text-destructive">{s.err.message || String(s.err)}</Muted>
  const d = s.data, notes = (d.notes || []).filter(Boolean).map((t) => <Note key={t}>{t}</Note>)
  if (k === 'connected') return <div className="grid gap-2">
    {d.rows.length ? <div className="divide-y">{d.rows.map((r) => <div className="flex items-start gap-3 py-2" key={r.number}><CoMark className="mt-0.5 size-7" name={r.name} /><div className="grid min-w-0 flex-1 gap-0.5"><div className="flex items-center justify-between gap-2"><a className="truncate text-sm font-medium hover:underline" href={U.company(r.number, r.name)}>{r.name}</a><St label={r.status} colour={r.colour} /></div><span className="text-xs text-muted-foreground">Linked through {r.links.slice(0, 3).map((l, i) => <span key={i}>{i ? '; ' : ''}{l.href ? <a className="underline-offset-4 hover:underline" href={l.href}>{l.name}</a> : l.name}, {l.role.toLowerCase()}</span>)}{r.links.length > 3 ? ` and ${r.links.length - 3} more` : ''}</span></div></div>)}</div> : null}{notes}</div>
  if (d.empty) return <div className="grid gap-2"><Muted>{d.empty}</Muted>{notes}</div>
  return <div className="grid gap-2"><SimRows items={d.items} />{notes}</div>
}
export function Similar({ vm }) {
  const [k, setK] = useState('nearby')
  return <Section icon={Building2} title="Similar companies" desc="Same activity code, nearby or UK-wide, and companies linked by people">
    <Tabs value={k} onValueChange={setK}><TabsList><TabsTrigger value="nearby">Nearby</TabsTrigger><TabsTrigger value="trade">Same trade</TabsTrigger><TabsTrigger value="connected"><Network />Connected</TabsTrigger></TabsList>
      <Hold k={k}><TabsContent value={k} className="pt-2"><SimBody key={k} k={k} vm={vm} /></TabsContent></Hold></Tabs>
  </Section>
}
export function UkEst({ vm }) {
  const u = vm.ukEstablishments
  return <Section icon={Building2} title="UK establishments" desc={String(u.length)}>{u.length ? <SimRows items={u} /> : <Muted>No UK establishments on record.</Muted>}</Section>
}
