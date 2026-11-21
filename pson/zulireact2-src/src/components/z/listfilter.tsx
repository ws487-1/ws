// @ts-nocheck
/* Shared filter bar for Saved and Recently viewed: All / Companies / People tabs, a text box and a status menu.
   The status menu lists every Companies House company status and the person states (see lib/status.ts), coloured like
   status text on company pages (bold; no pills). Counts show how many entries are in each state. */
import { useState } from 'react'
import { Search } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectSeparator, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { COMPANY_STATES, PERSON_STATES, stateOf } from '@/lib/status'
import { St } from './bits'

export const ANY = '__any'
export function useListFilter() {
  const [kind, setKind] = useState('all'), [text, setText] = useState(''), [status, setStatus] = useState(ANY)
  return { kind, setKind, text, setText, status, setStatus }
}
/* f = useListFilter(); isPerson(x), hay(x) = searchable text. Returns the filtered list. */
export function applyListFilter(list, f, isPerson, hay) {
  const t = f.text.trim().toLowerCase()
  const st = f.status
  return list.filter((x) => { const p = isPerson(x); return (f.kind === 'all' || (f.kind === 'person') === p) && (st === ANY || stateOf(x) === st) && (!t || hay(x).toLowerCase().includes(t)) })
}
export function ListFilter({ f, all, label = 'Search', isPerson }) {
  const counts = {}; for (const x of all) { const s = stateOf(x); if (s) counts[s] = (counts[s] || 0) + 1 }
  const item = (s) => <SelectItem key={s.v} value={s.v}><span className="flex w-full items-center justify-between gap-3"><St label={s.label} colour={s.colour} />{counts[s.v] ? <span className="text-xs tabular-nums text-muted-foreground">{counts[s.v]}</span> : null}</span></SelectItem>
  const showCo = f.kind !== 'person', showP = f.kind !== 'company'
  /* Switching tabs drops a status that no longer applies (e.g. a person state on the Companies tab). */
  const setKind = (k) => { f.setKind(k); if (f.status !== ANY && ((k === 'company' && f.status.startsWith('p:')) || (k === 'person' && f.status.startsWith('c:')))) f.setStatus(ANY) }
  const n = (k) => (k === 'all' ? all.length : all.filter((x) => (k === 'person') === isPerson(x)).length)
  return <div className="flex flex-wrap items-center gap-2">
    <Tabs value={f.kind} onValueChange={setKind}><TabsList aria-label="Show"><TabsTrigger value="all">All<span className="text-xs text-muted-foreground tabular-nums">{n('all')}</span></TabsTrigger><TabsTrigger value="company">Companies<span className="text-xs text-muted-foreground tabular-nums">{n('company')}</span></TabsTrigger><TabsTrigger value="person">People<span className="text-xs text-muted-foreground tabular-nums">{n('person')}</span></TabsTrigger></TabsList></Tabs>
    <div className="relative min-w-48 flex-1"><Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" /><Input type="search" className="pl-8" value={f.text} onChange={(e) => f.setText(e.target.value)} placeholder={label} aria-label={label} /></div>
    <Select value={f.status} onValueChange={f.setStatus}><SelectTrigger aria-label="Status" className="w-48"><SelectValue /></SelectTrigger>
      <SelectContent className="max-h-80"><SelectItem value={ANY}>Any status</SelectItem>
        {showCo ? <><SelectSeparator /><SelectGroup><SelectLabel>Companies</SelectLabel>{COMPANY_STATES.map(item)}</SelectGroup></> : null}
        {showP ? <><SelectSeparator /><SelectGroup><SelectLabel>People</SelectLabel>{PERSON_STATES.map(item)}</SelectGroup></> : null}
      </SelectContent></Select>
  </div>
}
