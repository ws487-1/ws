// @ts-nocheck
/* Expanded Charges page (consultation 4): headline figures, All / Outstanding / Satisfied tabs, then every charge in full
   with every field Companies House gives and links to its filings. Neutral wording, no warning colours, no timeline. */
import { Fragment, useEffect } from 'react'
import { FileText } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ErrorCard, PageHead, Pager, Rows, Hold, Muted } from '@/components/z/bits'
import { Kpi } from '@/components/z/board'
import { N } from '@/lib/legacy'
import { loadCharges, peekCharges, normNumber } from '@/lib/data'
import { useLoad, setTitle } from '@/lib/hooks'
import { useCrumbs } from '@/lib/crumbs'
import { withParams, U, canonical } from '@/lib/router'
import { CHARGE_ENUMS as E } from '@/lib/chargeEnums'
import { cn } from '@/lib/utils'

const CH_WEB = 'https://find-and-update.company-information.service.gov.uk'
const TABS = [['all', 'All'], ['outstanding', 'Outstanding'], ['satisfied', 'Satisfied']]
const PER = 20
const fd = (iso) => N.fmtDate(iso) || ''
const lab = (sec, k) => (k ? (E[sec] && E[sec][k]) || String(k).replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase()) : '')

/* The Companies House form code at the end of a filing label, e.g. "Registration of a charge (MR01)" → MR01. */
const formOf = (t) => { const m = /\(([A-Z0-9]+(?:\s?Scot)?)\)\s*$/.exec(lab('filing_type', t) || ''); return m ? m[1] : '' }
const filingText = (t) => (lab('filing_type', t) || '').replace(/\s*\([A-Z0-9 ]+\)\s*$/, '')

const FLAGS = ['contains_fixed_charge', 'contains_floating_charge', 'floating_charge_covers_all', 'contains_negative_pledge', 'chargor_acting_as_bare_trustee']
function Flags({ p }) {
  const f = FLAGS.filter((k) => p && p[k])
  return <ul className="grid gap-0.5">{f.map((k) => <li key={k}>{E['particular-flags'][k]}</li>)}</ul>
}

function ChargeCard({ c }) {
  const r = c.raw || {}, p = r.particulars || {}, sd = r.secured_details || {}, alt = r.scottish_alterations || {}
  const hasFlags = FLAGS.some((k) => p[k])
  const persons = (r.persons_entitled || []).map((x) => x.name).filter(Boolean)
  const status = c.status === 'outstanding' ? 'Outstanding' : c.status === 'part-satisfied' ? 'Part satisfied' : 'Satisfied' + (c.satisfied ? ' ' + c.satisfied : '')
  const rows = [
    ['Charge code', r.charge_code ? <span className="font-mono text-xs">{r.charge_code}</span> : ''],
    ['Charge number', r.charge_number ? String(r.charge_number) : ''],
    ['Type', r.classification ? r.classification.description : ''],
    ['Created', fd(r.created_on)],
    ['Delivered to Companies House', fd(r.delivered_on)],
    ['Instrument dated', fd(r.covering_instrument_date)],
    ['Acquired', fd(r.acquired_on)],
    ['Satisfied', fd(r.satisfied_on)],
    ['Resolved', fd(r.resolved_on)],
    ['Persons entitled', persons.length ? <ul className="grid gap-0.5">{persons.map((x, i) => <li key={i}>{x}</li>)}{r.more_than_four_persons_entitled ? <li className="text-muted-foreground">More than four persons entitled</li> : null}</ul> : r.more_than_four_persons_entitled ? 'More than four persons entitled' : ''],
    [p.description ? lab('particular-description', p.type) || 'Particulars' : '', p.description && p.description !== 'N/A.' ? <span className="whitespace-pre-line">{p.description}</span> : ''],
    ['Charge terms', hasFlags ? <Flags p={p} /> : ''],
    [sd.description ? lab('secured-details-description', sd.type) || 'Secured' : '', sd.description ? <span className="whitespace-pre-line">{sd.description}</span> : ''],
    ['Property released', lab('assets-ceased-released', r.assets_ceased_released)],
    ['Scottish alterations', [alt.has_alterations_to_order && 'Alterations to the order', alt.has_alterations_to_prohibitions && 'Alterations to prohibitions', alt.has_alterations_to_provisions && 'Alterations to provisions'].filter(Boolean).join(', ')],
    ['Insolvency cases', (r.insolvency_cases || []).map((x) => 'Case ' + x.case_number).join(', ')],
  ].filter((x) => x[0] && x[1])
  const tx = (r.transactions || []).slice().sort((a, b) => String(a.delivered_on).localeCompare(String(b.delivered_on)))
  return <div className="grid gap-3 py-5 first:pt-1">
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
      <span className="font-medium">{c.entitled.join(', ') || c.title}{c.moreEntitled ? ' and others' : ''}</span>
      <span className={cn('text-sm font-semibold', c.outstanding ? 'text-foreground' : 'text-muted-foreground')}>{status}</span>
    </div>
    <dl className="grid gap-x-6 text-sm sm:grid-cols-[13rem_minmax(0,1fr)] sm:gap-y-1.5">{rows.map(([k, v]) => <Fragment key={k}><dt className="text-muted-foreground">{k}</dt><dd className="mb-2 min-w-0 [overflow-wrap:anywhere] sm:mb-0">{v}</dd></Fragment>)}</dl>
    {tx.length ? <div className="grid gap-1"><div className="text-xs font-medium text-muted-foreground">Filings</div>
      <ul className="grid gap-1 text-sm">{tx.map((t, i) => { const href = t.links && t.links.filing ? CH_WEB + t.links.filing + '/document?format=pdf&download=0' : '', f = formOf(t.filing_type)
        return <li key={i} className="flex flex-wrap items-baseline gap-x-2"><span className="w-24 shrink-0 tabular-nums text-muted-foreground">{fd(t.delivered_on)}</span>
          {href ? <a className="inline-flex items-baseline gap-1.5 underline-offset-4 hover:underline" href={href} target="_blank" rel="noopener"><FileText className="size-3.5 translate-y-0.5 text-muted-foreground" />{filingText(t.filing_type)}</a> : <span>{filingText(t.filing_type)}</span>}
          {f ? <span className="font-mono text-xs text-muted-foreground">{f}</span> : null}{t.insolvency_case_number ? <span className="text-xs text-muted-foreground">insolvency case {t.insolvency_case_number}</span> : null}</li> })}</ul></div> : null}
  </div>
}

export function ChargesPage({ route, n: raw }) {
  const n = normNumber(decodeURIComponent(raw || ''))
  const s = useLoad(() => loadCharges(n), [n], () => peekCharges(n))
  const vm = s.data && s.data.vm, c = s.data && s.data.charges
  const name = vm ? vm.name : n
  useCrumbs([{ label: 'Companies', href: '#/search' }, { label: name, href: U.company(n) }, { label: 'Charges' }], [name])
  useEffect(() => { setTitle(vm ? 'Charges · ' + name : 'Charges'); if (vm) canonical(U.charges(n, vm.name)) }, [vm, route.raw])
  const qt = route.q.get('tab'), tab = TABS.some((t) => t[0] === qt) ? qt : 'all'
  const page = Math.max(1, parseInt(route.q.get('page'), 10) || 1)
  const path = U.charges(n, vm && vm.name).slice(1)
  if (s.err) return <div className="z-stack"><ErrorCard e={s.err} /></div>
  const items = c ? c.items : []
  const out = items.filter((x) => x.outstanding), sat = items.filter((x) => !x.outstanding)
  const part = items.filter((x) => x.status === 'part-satisfied').length
  const list = tab === 'outstanding' ? out : tab === 'satisfied' ? sat : items
  const pages = Math.max(1, Math.ceil(list.length / PER)), pg = Math.min(page, pages), shown = list.slice((pg - 1) * PER, pg * PER)
  const lenders = new Set(items.flatMap((x) => x.entitled))
  const first = items.map((x) => x.createdIso).filter(Boolean).sort()[0]
  const total = c ? c.total : 0
  return <div className="z-stack z-exp-page">
    <PageHead title="Charges" desc={vm ? <><a className="font-medium text-foreground underline-offset-4 hover:underline" href={U.company(n)}>{vm.name}</a> · No. {n}{total ? ` · ${total} registered${first ? ' since ' + first.slice(0, 4) : ''}` : ''}</> : 'No. ' + n} />
    {!c ? <Card><CardContent><Rows n={6} /></CardContent></Card> : !total ? <Card><CardContent><Muted>No charges registered against this company. A charge is security a lender takes over company assets, like a mortgage or debenture; none has been filed here.</Muted></CardContent></Card> : <>
      <Card><CardContent><div className="flex flex-wrap gap-x-10 gap-y-3">
        <Kpi label="Outstanding" value={out.length - part} /><Kpi label="Part satisfied" value={part} /><Kpi label="Satisfied" value={sat.length} /><Kpi label="Lenders" value={lenders.size} />
        {c.lastSatisfiedIso ? <Kpi label="Latest satisfied" value={N.fmtDate(c.lastSatisfiedIso)} /> : null}
      </div></CardContent></Card>
      <Card><CardContent className="grid gap-2">
        <Tabs value={tab} onValueChange={(v) => location.replace('#' + withParams(path, { tab: v === 'all' ? '' : v }))}><TabsList>{TABS.map(([k, l]) => <TabsTrigger key={k} value={k}>{l} {k === 'all' ? items.length : k === 'outstanding' ? out.length : sat.length}</TabsTrigger>)}</TabsList></Tabs>
        {items.length < total ? <p className="text-xs text-muted-foreground">Showing {items.length} of {total} charges loaded from Companies House.</p> : null}
        <Hold k={tab + '|' + pg}><div key={tab + '|' + pg} className="z-in divide-y">{shown.length ? shown.map((x, i) => <ChargeCard key={(x.number || i) + x.createdIso} c={x} />) : <p className="py-4 text-sm text-muted-foreground">{tab === 'outstanding' ? 'No outstanding charges.' : 'No satisfied charges.'}</p>}</div></Hold>
        {pages > 1 ? <Pager page={pg} pages={pages} total={list.length} from={(pg - 1) * PER + 1} to={Math.min(pg * PER, list.length)} href={(p) => '#' + withParams(path, { tab: tab === 'all' ? '' : tab, page: p > 1 ? String(p) : '' })} /> : null}
      </CardContent></Card>
    </>}
  </div>
}
