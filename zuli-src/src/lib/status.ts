// @ts-nocheck
/* Status filter for Saved and Recently viewed (consultation 3, item 4).
   Companies: every company_status Companies House defines (constants.yml / our enums: active, dissolved, liquidation,
   receivership, converted-closed, voluntary-arrangement, insolvency-proceedings, administration, open, closed,
   registered, removed), coloured like company pages: green = trading/open, red = dissolved or insolvent, amber =
   converted/closed, grey = closed/removed.
   People: CH has no status on a person, so we derive one from their appointments: in post (at least one current
   appointment), resigned (all appointments ended), disqualified (a disqualification record), and for owner-only records
   current / ceased. */
import { E } from './legacy'
const CO_COLOUR = { active: 'green', open: 'green', registered: 'green', dissolved: 'red', liquidation: 'red', receivership: 'red', administration: 'red', 'voluntary-arrangement': 'red', 'insolvency-proceedings': 'red', 'converted-closed': 'amber', closed: 'grey', removed: 'grey' }
const CO_ORDER = ['active', 'dissolved', 'liquidation', 'administration', 'receivership', 'voluntary-arrangement', 'insolvency-proceedings', 'converted-closed', 'open', 'closed', 'registered', 'removed']
export const COMPANY_STATES = CO_ORDER.map((k) => ({ v: 'c:' + k, label: (E.company_status && E.company_status[k]) || k, colour: CO_COLOUR[k] || 'grey' }))
export const PERSON_STATES = [
  { v: 'p:active', label: 'In post', colour: 'green' },
  { v: 'p:resigned', label: 'Resigned', colour: 'grey' },
  { v: 'p:disqualified', label: 'Disqualified', colour: 'red' },
  { v: 'p:psc-current', label: 'Owner, current', colour: 'green' },
  { v: 'p:psc-ceased', label: 'Owner, ceased', colour: 'grey' },
]
const LABEL_TO_CODE = () => Object.fromEntries(Object.entries(E.company_status || {}).map(([k, v]: any) => [String(v).toLowerCase(), k]))
/* The status value ('c:active', 'p:resigned', …) of a saved or recently viewed entry; '' when we never recorded one. */
export function stateOf(x) {
  const person = x.kind ? x.kind === 'person' : x.type !== 'company'
  if (!person) { const c = x.st || (x.status ? LABEL_TO_CODE()[String(x.status).toLowerCase()] : ''); return c ? 'c:' + c : '' }
  if (x.pst) return 'p:' + x.pst
  if (/disqualified/i.test(x.sub || '') || String(x.key || x.id || '').startsWith('disq:')) return 'p:disqualified'
  return ''
}
export const stateInfo = (v) => COMPANY_STATES.concat(PERSON_STATES).find((s) => s.v === v)
