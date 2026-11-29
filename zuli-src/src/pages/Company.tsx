// @ts-nocheck
import { useEffect, useState } from 'react'
import { Calendar, Users, ChartPie, Landmark } from 'lucide-react'
import { Stat, ProfileSkeleton, ErrorCard, ProfileCtx } from '@/components/z/bits'
import { CompanyHeader, Deadlines, People, Ownership, Charges, Insolvency, Filings, Similar, UkEst, Board } from '@/components/z/tiles'
import { ReportButton } from '@/components/z/report'
import { loadCompany, peekCompany, nation, normNumber } from '@/lib/data'
import { useLoad, setTitle } from '@/lib/hooks'
import { useCrumbs } from '@/lib/crumbs'
import { useTweaks } from '@/lib/tweaks'
import { addViewed } from '@/lib/store'
import { U, canonical } from '@/lib/router'
import { cn } from '@/lib/utils'

const ICONS = { age: Calendar, directors: Users, owners: ChartPie, charges: Landmark }
const natCache = {}
/* Company profile, layout C (Will's pick): Deadlines | People paired; Ownership full width; Officer changes | Charges
   paired again (consultation 4). Ownership and Charges always show, with an empty state when there's nothing on record. */
export function CompanyPage({ route, n: raw }) {
  const n = normNumber(decodeURIComponent(raw || ''))
  const s = useLoad(() => loadCompany(n), [n], () => peekCompany(n))
  const [nat, setNat] = useState(natCache[n] || null)
  const [tw] = useTweaks()
  const name = s.data ? s.data.vm.name : n
  useCrumbs([{ label: 'Companies', href: '#/search' }, { label: name }], [name])
  useEffect(() => { setTitle(s.data ? s.data.vm.name : n) }, [n])
  useEffect(() => {
    if (!s.data) return
    const vm = s.data.vm
    setTitle(vm.name); addViewed('company', vm.number, vm.name, { st: vm.status.code, status: vm.status.label, colour: vm.status.colour })
    let live = true; nation(vm).then((x) => { natCache[n] = x; live && setNat(x) }).catch(() => {})
    return () => { live = false }
  }, [s.data])
  useEffect(() => { if (s.data) canonical(U.company(s.data.vm.number, s.data.vm.name)) }, [s.data, route.raw])
  if (s.loading) return <ProfileSkeleton />
  if (s.err) return <ErrorCard e={s.err} />
  const { vm, ukEst } = s.data
  const f = Object.fromEntries(vm.keyFacts.map((x) => [x.key, x]))
  const stat = (k, href?) => (f[k] ? <Stat label={f[k].label} value={f[k].value} sub={f[k].sub} tone={f[k].tone} icon={ICONS[k]} href={href} style={tw.stat} /> : null)
  const report = <ReportButton number={vm.number} />
  return <ProfileCtx.Provider value={{ here: route.key, name: vm.name }}>
    <div className={cn('z-stack', !s.cached && 'z-fade')}>
      <CompanyHeader vm={vm} nat={nat} report={report} />
      <div className="bento">
        <div className="s3">{stat('age')}</div><div className="s3">{stat('directors', U.officers(vm.number, 'table'))}</div><div className="s3">{stat('owners')}</div><div className="s3">{stat('charges')}</div>
        {vm.insolvency.cases.length ? <div className="s12"><Insolvency vm={vm} /></div> : null}
        <div className="s4"><Deadlines vm={vm} /></div>
        <div className="s8"><People vm={vm} /></div>
        <div className="s12"><Ownership vm={vm} wide /></div>
        <div className="s6"><Board vm={vm} /></div>
        <div className="s6"><Charges vm={vm} /></div>
        <div className="s12"><Filings vm={vm} /></div>
        {ukEst ? <><div className="s5"><Similar vm={vm} /></div><div className="s7"><UkEst vm={vm} /></div></> : <div className="s12"><Similar vm={vm} /></div>}
      </div>
    </div>
  </ProfileCtx.Provider>
}
