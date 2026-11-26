// @ts-nocheck
/* Officer history shared by the Officers page and the Officer changes tile: KPIs, the Changes feed and its rows.
   (The board-size graph and Timeline were dropped in consultation 5; they live on in git history.) */
import { U } from '@/lib/router'
import { cn } from '@/lib/utils'

export const TODAY = () => new Date().toISOString().slice(0, 10)
const MS_Y = 365.25 * 864e5
export const months = (a, b) => Math.max(0, Math.round((new Date(b + 'T00:00:00Z') - new Date(a + 'T00:00:00Z')) / (MS_Y / 12)))
export const tenure = (a, b) => { if (!a) return ''; const m = months(a, b || TODAY()); return m < 1 ? '<1m' : m < 12 ? m + 'm' : Math.floor(m / 12) + 'y' + (m % 12 ? ' ' + (m % 12) + 'm' : '') }
export const yearsAgo = (y) => { const d = new Date(); d.setUTCFullYear(d.getUTCFullYear() - y); return d.toISOString().slice(0, 10) }
export const RANGES = [['12m', '12m', 1], ['2y', '2y', 2], ['5y', '5y', 5], ['10y', '10y', 10], ['all', 'All', 0]]
export const rangeStart = (r) => { const x = RANGES.find((q) => q[0] === r); return x && x[2] ? yearsAgo(x[2]) : '' }

export function kpis(all) {
  const today = TODAY(), cut5 = yearsAgo(5)
  const dated = all.filter((o) => o.appointedIso)
  const avg = dated.length ? dated.reduce((a, o) => a + months(o.appointedIso, o.resignedIso || today), 0) / dated.length / 12 : null
  return { inPost: all.filter((o) => !o.resignedIso).length, avg: avg == null ? '–' : avg.toFixed(1) + 'y', total: all.length, resigned5: all.filter((o) => o.resignedIso && o.resignedIso >= cut5).length }
}
export const Kpi = ({ label, value, className = '' }) => <div className={cn('grid gap-0.5', className)}><span className="text-xs text-muted-foreground">{label}</span><span className="z-stat-v text-xl font-semibold tabular-nums tracking-tight">{value}</span></div>
export function KpiRow({ all, className = '' }) {
  const k = kpis(all)
  return <div className={cn('flex flex-wrap gap-x-8 gap-y-3', className)}><Kpi label="In post" value={k.inPost} /><Kpi label="Average tenure" value={k.avg} /><Kpi label="Appointments on record" value={k.total} /><Kpi label="Resigned in 5y" value={k.resigned5} /></div>
}

export function events(all) {
  const ev = []
  for (const o of all) { if (o.appointedIso) ev.push({ kind: 'appointed', iso: o.appointedIso, date: o.appointed, o }); if (o.resignedIso) ev.push({ kind: 'resigned', iso: o.resignedIso, date: o.resigned, o }) }
  return ev.sort((a, b) => b.iso.localeCompare(a.iso) || (a.kind === 'resigned' ? -1 : 1))
}

export function ChangesFeed({ all, from = '' }) {
  const ev = events(all).filter((e) => !from || e.iso >= from)
  if (!ev.length) return <p className="text-sm text-muted-foreground">No appointments or resignations in this period.</p>
  const years = []; for (const e of ev) { const y = e.iso.slice(0, 4); let g = years[years.length - 1]; if (!g || g.y !== y) years.push(g = { y, items: [] }); g.items.push(e) }
  return <div className="grid gap-5">{years.map((g) => { const a = g.items.filter((e) => e.kind === 'appointed').length, r = g.items.length - a; return <section key={g.y} className="grid gap-1">
    <h3 className="flex items-baseline gap-2 border-b pb-1 text-sm font-semibold">{g.y}<span className="text-xs font-normal text-muted-foreground">{[a && a + ' appointed', r && r + ' resigned'].filter(Boolean).join(' · ')}</span></h3>
    <ul className="divide-y">{g.items.map((e, i) => <ChangeRow key={i} e={e} />)}</ul></section> })}</div>
}
export function ChangeRow({ e, compact = false }) {
  const o = e.o
  const note = e.kind === 'resigned' ? (o.appointedIso ? 'after ' + tenure(o.appointedIso, o.resignedIso) : '') : o.resignedIso ? 'served ' + tenure(o.appointedIso, o.resignedIso) : 'in post'
  return <li className={cn('grid grid-cols-[5.5rem_5.5rem_minmax(0,1fr)] items-baseline gap-x-3 py-1.5 text-sm sm:grid-cols-[6.5rem_6rem_minmax(0,1fr)_auto]', compact && 'sm:grid-cols-[5.75rem_5.5rem_minmax(0,1fr)_auto] py-1')}>
    <span className="tabular-nums text-muted-foreground">{e.date}</span>
    <span className={cn('text-xs font-semibold uppercase tracking-wide', e.kind === 'resigned' && 'text-muted-foreground')} style={e.kind === 'appointed' ? { color: 'var(--ok)' } : undefined}>{e.kind}</span>
    <span className="min-w-0"><span className="font-medium">{o.officerId ? <a className="hover:underline" href={U.person(o.officerId, o.name)}>{o.name}</a> : o.name}</span> <span className="text-muted-foreground">{o.roleLabel.toLowerCase()}</span></span>
    <span className="col-start-3 text-xs text-muted-foreground sm:col-start-auto sm:text-right">{note}</span>
  </li>
}

