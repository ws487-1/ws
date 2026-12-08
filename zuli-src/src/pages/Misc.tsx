// @ts-nocheck
import { ClearAllButton } from '@/components/z/confirm'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { Sun, Moon, Monitor, SunMoon } from 'lucide-react'
import { useTweaks } from '@/lib/tweaks'
import { useEffect, useState } from 'react'
import { Trash2, Bell, KeyRound, FlaskConical, RotateCcw } from 'lucide-react'
import { Slider } from '@/components/ui/slider'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useAvatars, setAvatars, isDefault } from '@/lib/avatars'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Mark, St, PageHead, Muted, Hold, Ini, CoMark } from '@/components/z/bits'
import { ListFilter, useListFilter, applyListFilter } from '@/components/z/listfilter'
import { stateInfo, stateOf } from '@/lib/status'
import { N } from '@/lib/legacy'
import { setTitle } from '@/lib/hooks'
import { useCrumbs } from '@/lib/crumbs'
import { note } from '@/lib/toast'
import { SLOT, lsSet, chKey, cleanKey, restoreSaved, removeSaved, saved, savedHref, savedKey, setChKey } from '@/lib/store'

/* Saved: one list of companies and people, newest first, with All / Companies / People tabs, a text filter and the
   full status menu (shared with Recently viewed). */
const isP = (x) => x.kind === 'person'
export function SavedPage() {
  const f = useListFilter(), [, bump] = useState(0)
  useCrumbs([{ label: 'Saved' }], [])
  useEffect(() => setTitle('Saved'), [])
  const all = saved().slice().sort((a, b) => String(b.savedAt).localeCompare(String(a.savedAt)))
  const list = applyListFilter(all, f, isP, (x) => [x.name, x.number, x.town, x.sub].join(' '))
  const when = (x) => (x.noDate ? '' : x.dateOnly ? 'saved ' + N.fmtDate(x.savedAt.slice(0, 10)) : 'saved ' + N.fmtDate(x.savedAt.slice(0, 10)) + ', ' + new Date(x.savedAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }))
  const clearAll = () => { const prev = saved(); lsSet(SLOT.saved, []); bump((n) => n + 1); note('Cleared saved', { action: { label: 'Undo', onClick: () => { lsSet(SLOT.saved, prev); bump((n) => n + 1) } } }) }
  const pst = (x) => { const i = stateInfo(stateOf(x)); return i && i.v.startsWith('p:') ? <St label={i.label} colour={i.colour} /> : null }
  return <div className="z-stack">
    <PageHead title="Saved" desc="Companies and people you have saved in this browser, newest first." action={<ClearAllButton count={all.length} onConfirm={clearAll} title="Clear everything you've saved?" body={`This removes all ${all.length} saved compan${all.length === 1 ? 'y or person' : 'ies and people'} from this browser.`} />} />
    <Card><CardContent className="grid gap-4">
      <ListFilter f={f} all={all} label="Search saved" isPerson={isP} />
      <Hold k={f.kind + '|' + f.status}>{!all.length ? <Muted>Nothing saved yet. Use Save on a company or person page.</Muted> : !list.length ? <Muted>Nothing saved matches.</Muted> :
        <div className="divide-y z-in" key={f.kind + f.status}>{list.map((x) => <div className="flex items-center gap-3 py-2.5" key={savedKey(x)}><Mark kind={x.kind === 'person' ? 'person' : 'company'} name={x.name} /><div className="grid min-w-0 flex-1 gap-0.5"><a className="truncate font-medium hover:underline" href={savedHref(x)}>{x.name}</a>
          <span className="text-xs text-muted-foreground">{x.kind === 'person' ? <>{pst(x)}{pst(x) ? ' · ' : ''}{[x.sub, when(x)].filter(Boolean).join(' · ')}</> : <><St label={x.status} colour={x.colour} /> · {['No. ' + x.number, x.town, when(x)].filter(Boolean).join(' · ')}</>}</span></div>
          <Button variant="ghost" size="icon-sm" aria-label={'Remove ' + x.name + ' from saved'} onClick={() => { removeSaved(savedKey(x)); bump((n) => n + 1); note('Removed from saved', { description: x.name, action: { label: 'Undo', onClick: () => { restoreSaved(x); bump((n) => n + 1) } } }) }}><Trash2 /></Button></div>)}</div>}</Hold>
    </CardContent></Card></div>
}

export function AlertsPage() {
  useCrumbs([{ label: 'Alerts' }], [])
  useEffect(() => setTitle('Alerts'), [])
  return <div className="z-stack"><PageHead title="Alerts" /><Card><CardContent className="grid justify-items-center gap-3 py-10 text-center"><span className="grid size-12 place-items-center rounded-full bg-muted"><Bell className="size-5" /></span><p className="font-medium">Work in progress</p><Muted>Alerts for filings and officer changes are coming.</Muted></CardContent></Card></div>
}

/* Settings: the Companies House key, under the same localStorage key as /pson/zuli. */
export function SettingsPage() {
  const [has, setHas] = useState(!!chKey()), [v, setV] = useState(''), [msg, setMsg] = useState('')
  useCrumbs([{ label: 'Settings' }], [])
  useEffect(() => setTitle('Settings'), [])
  return <div className="z-stack"><PageHead title="Settings" desc="Stored only in this browser." />
    <Card className="max-w-2xl"><form autoComplete="off" onSubmit={(e) => { e.preventDefault(); const c = cleanKey(v); if (!c) { setMsg('Paste a key first.'); return } setChKey(c); setV(''); setHas(true); setMsg('Saved.') }} className="grid gap-6">
      <CardHeader><CardTitle className="flex items-center gap-2"><KeyRound className="size-4" />Companies House API key</CardTitle><CardDescription>Free from developer.company-information.service.gov.uk (REST key). Add {location.origin} under the key's JavaScript domains so this page can use it.</CardDescription></CardHeader>
      <CardContent className="grid gap-2"><Label htmlFor="chk">API key</Label><Input id="chk" type="password" value={v} onChange={(e) => setV(e.target.value)} placeholder={has ? 'Saved. Paste a new key to replace it.' : 'Paste your key'} /><p className="text-sm text-muted-foreground" role="status">{msg || (has ? 'A key is saved.' : 'No key saved yet.')}</p></CardContent>
      <CardFooter className="gap-2 border-t"><Button type="submit">Save key</Button>{has ? <Button variant="outline" type="button" onClick={() => { setChKey(''); setHas(false); setMsg('Removed.') }}>Remove key</Button> : null}</CardFooter>
    </form></Card>
    <AppearanceCard />
    <ExperimentalCard /></div>
}
/* Appearance: light / dark / system (moved here from the experimental panel; a real preference). */
function AppearanceCard() {
  const [tw, set] = useTweaks()
  return <Card className="max-w-2xl"><CardHeader><CardTitle className="flex items-center gap-2"><SunMoon className="size-4" />Appearance</CardTitle><CardDescription>Light, dark, or follow your device.</CardDescription></CardHeader>
    <CardContent><ToggleGroup type="single" variant="outline" value={tw.mode} onValueChange={(x) => x && set('mode', x)} aria-label="Colour mode" className="w-full max-w-sm">
      <ToggleGroupItem value="light" className="flex-1"><Sun />Light</ToggleGroupItem><ToggleGroupItem value="dark" className="flex-1"><Moon />Dark</ToggleGroupItem><ToggleGroupItem value="system" className="flex-1"><Monitor />System</ToggleGroupItem></ToggleGroup></CardContent></Card>
}

/* Experimental (t431u, 8 Dec 2026): avatar look for people and companies. Saved in this browser ('zuli.avatars') and
   applied live everywhere Ini/CoMark render. Defaults are the look before this round, so nothing changes until a
   setting is moved. */
const PREV_PEOPLE = ['Nikolay Storonskiy', 'Vladyslav Yatsenko', 'Martin Gilbert', 'Caroline Britton', 'Michael Sherwood']
const PREV_COS = ['Revolut Ltd', 'Tesco PLC', 'Monzo Bank Limited']
const COLOURS = [['default', 'Zuli blue shades (original)'], ['accent', 'Accent shades'], ['mono', 'Greyscale'], ['multi', 'Multi-colour'], ['custom', 'Custom hue range']]
const COMPANY = [['icon', 'Grey circle with building icon (original)'], ['accent-icon', 'Accent tint with building icon'], ['accent-initials', 'Accent with initials'], ['outline', 'Accent outline with initials'], ['mono-initials', 'Grey with initials'], ['none', 'No marker']]
function XRow({ label, hint = null, children }) {
  return <div className="grid gap-2 sm:grid-cols-[11rem_minmax(0,1fr)] sm:items-center sm:gap-4"><div className="grid gap-0.5"><Label className="text-sm">{label}</Label>{hint ? <span className="text-xs text-muted-foreground">{hint}</span> : null}</div><div className="min-w-0">{children}</div></div>
}
function XSlider({ value, onChange, min, max, step = 1, unit = '', label }) {
  return <div className="flex items-center gap-3"><Slider className="max-w-xs flex-1" min={min} max={max} step={step} value={[value]} onValueChange={(x) => onChange(x[0])} aria-label={label} /><span className="w-12 text-right text-sm tabular-nums text-muted-foreground">{value}{unit}</span></div>
}
function ExperimentalCard() {
  const v = useAvatars(), set = (p) => setAvatars(p)
  const sel = (val, opts, onChange, label) => <Select value={val} onValueChange={onChange}><SelectTrigger className="w-full max-w-xs" aria-label={label}><SelectValue /></SelectTrigger><SelectContent>{opts.map(([k, l]) => <SelectItem key={k} value={k}>{l}</SelectItem>)}</SelectContent></Select>
  const tg = (val, opts, onChange, label, disabled = false) => <ToggleGroup type="single" variant="outline" size="sm" value={String(val)} onValueChange={(x) => x && onChange(x)} aria-label={label} disabled={disabled}>{opts.map(([k, l]) => <ToggleGroupItem key={k} value={k} className="px-3">{l}</ToggleGroupItem>)}</ToggleGroup>
  return <Card className="max-w-2xl"><CardHeader><CardTitle className="flex items-center gap-2"><FlaskConical className="size-4" />Experimental</CardTitle><CardDescription>Profile pictures for people and companies. Changes apply straight away across Zuli and are saved in this browser only.</CardDescription></CardHeader>
    <CardContent className="grid gap-5">
      <div className="grid gap-3 rounded-md border p-4" aria-label="Preview">
        <span className="text-xs font-medium text-muted-foreground">Preview</span>
        <div className="flex flex-wrap items-center gap-3">{PREV_PEOPLE.map((n) => <Ini key={n} name={n} />)}<span className="mx-1 h-6 w-px bg-border" />{PREV_COS.map((n) => <CoMark key={n} name={n} />)}</div>
        <div className="flex items-center gap-3"><Ini name="Nikolay Storonskiy" className="size-12 text-base [&_svg]:size-5" /><div className="grid text-sm"><span className="font-medium">Nikolay Storonskiy</span><span className="text-muted-foreground">Director · Revolut Ltd</span></div><span className="mx-2 h-8 w-px bg-border" /><CoMark name="Revolut Ltd" className="size-12 text-base [&_svg]:size-5" /><div className="grid text-sm"><span className="font-medium">Revolut Ltd</span><span className="text-muted-foreground">08804411 · Active</span></div></div>
      </div>
      <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">People</p>
      <XRow label="Colour range">{sel(v.colour, COLOURS, (x) => set({ colour: x }), 'Colour range')}</XRow>
      {v.colour === 'custom' ? <XRow label="Hue range" hint={v.hueFrom + '° to ' + v.hueTo + '°'}><div className="grid max-w-xs gap-2">
        <div className="h-2 rounded-sm" style={{ background: `linear-gradient(90deg, ${[0, .25, .5, .75, 1].map((t) => `oklch(.7 .14 ${Math.round(+v.hueFrom + (v.hueTo - v.hueFrom) * t)})`).join(', ')})` }} />
        <XSlider label="Hue from" min={0} max={360} step={5} unit="°" value={v.hueFrom} onChange={(x) => set({ hueFrom: x })} />
        <XSlider label="Hue to" min={0} max={360} step={5} unit="°" value={v.hueTo} onChange={(x) => set({ hueTo: x })} /></div></XRow> : null}
      <XRow label="Initials">{tg(v.initials, [['on', 'Show'], ['off', 'Icon only']], (x) => set({ initials: x }), 'Initials')}</XRow>
      <XRow label="Letters" hint="People and company initials">{tg(v.letters, [['1', '1 letter'], ['2', '2 letters']], (x) => set({ letters: +x }), 'Letters', v.initials !== 'on')}</XRow>
      <p className="pt-1 text-xs font-medium tracking-wide text-muted-foreground uppercase">Companies</p>
      <XRow label="Company style">{sel(v.company, COMPANY, (x) => set({ company: x }), 'Company style')}</XRow>
      <p className="pt-1 text-xs font-medium tracking-wide text-muted-foreground uppercase">Both</p>
      <XRow label="Background opacity" hint="Lower is more transparent"><XSlider label="Background opacity" min={0} max={100} step={5} unit="%" value={v.opacity} onChange={(x) => set({ opacity: x })} /></XRow>
      <XRow label="Size"><XSlider label="Size" min={70} max={150} step={5} unit="%" value={v.size} onChange={(x) => set({ size: x })} /></XRow>
      <XRow label="Shape">{tg(v.shape, [['circle', 'Circle'], ['rounded', 'Rounded'], ['square', 'Square']], (x) => set({ shape: x }), 'Shape')}</XRow>
    </CardContent>
    <CardFooter className="gap-3 border-t"><Button variant="outline" disabled={isDefault(v)} onClick={() => { setAvatars(null); note('Profile pictures reset to default') }}><RotateCcw />Reset to default</Button><span className="text-xs text-muted-foreground">{isDefault(v) ? 'Using the default look.' : 'Custom look in this browser.'}</span></CardFooter></Card>
}
