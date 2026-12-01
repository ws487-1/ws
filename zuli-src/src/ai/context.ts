// @ts-nocheck
/* Companies House context for the assistant, built in the browser from the same loaders the company page uses (so the
   page and the chat share one set of CH calls). Every record gets a short id ([co], [o1], [f3]…) that the model puts
   after a claim; the chat turns those into source chips that open the filing PDF or the Zuli page. */
import { E } from '@/lib/legacy'
import { ch, loadCompany, normNumber } from '@/lib/data'
import { U } from '@/lib/router'

const CH_WEB = 'https://find-and-update.company-information.service.gov.uk'
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
export const fmtD = (iso) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || ''); return m ? `${+m[3]} ${MON[+m[2] - 1]} ${m[1]}` : '' }
const dob = (d) => (d && d.year ? `${MON[(d.month || 1) - 1]} ${d.year}` : '')
const cap = (s) => String(s || '').replace(/-/g, ' ').replace(/^\w/, (c) => c.toUpperCase())
const lab = (group, code) => { const g = E[group] || {}; return g[code] || cap(code) }
function fill(tpl, vals = {}) {
  return String(tpl || '').replace(/\*\*/g, '').replace(/\{([a-z_]+)\}/g, (m, k) => { const v = vals[k]; if (v == null || v === '') return ''; return /^\d{4}-\d{2}-\d{2}$/.test(v) ? fmtD(v) : String(v) }).replace(/\s+/g, ' ').replace(/\s([,.])/g, '$1').trim()
}
const filingTitle = (f) => { const code = f.description, v = f.description_values || {}; if (!code || code === 'legacy') return v.description || f.type || 'Filing'; const t = E.fh_description && E.fh_description[code]; return t ? fill(t, v) : v.description || cap(code) }
const addr = (a) => a ? [a.care_of, a.po_box, a.premises, a.address_line_1, a.address_line_2, a.locality, a.region, a.postal_code, a.country].filter(Boolean).join(', ') : ''
const lastId = (s) => String(s || '').split('/').filter(Boolean).pop()

/* Source registry shared by every context block in this browser tab. */
export const SOURCES = new Map()
const reg = (id, s) => { SOURCES.set(id, s); return id }

export function contextFrom(raw, prefix = '') {
  const p = raw.profile, n = p.company_number, name = p.company_name, lines = [], P = (x) => prefix + x
  const acc = p.accounts || {}, cs = p.confirmation_statement || {}
  reg(P('co'), { kind: 'ch', label: name, sub: 'Company profile', href: U.company(n, name), ext: CH_WEB + '/company/' + n })
  lines.push(`[${P('co')}] ${name}, company number ${n}. Status: ${lab('company_status', p.company_status)}${p.company_status_detail ? ' (' + lab('company_status_detail', p.company_status_detail) + ')' : ''}. Type: ${lab('company_type', p.type)}. Incorporated ${fmtD(p.date_of_creation)}${p.date_of_cessation ? ', dissolved ' + fmtD(p.date_of_cessation) : ''}. Jurisdiction: ${lab('jurisdiction', p.jurisdiction)}.`)
  lines.push(`[${P('co')}] Registered office: ${addr(p.registered_office_address)}.`)
  if (p.sic_codes) lines.push(`[${P('co')}] SIC codes: ${p.sic_codes.map((c) => c + ' ' + (E.sic_descriptions && E.sic_descriptions[c] || '')).join('; ')}.`)
  if (p.previous_company_names && p.previous_company_names.length) lines.push(`[${P('co')}] Previous names: ${p.previous_company_names.map((x) => `${x.name} (${fmtD(x.effective_from)} to ${fmtD(x.ceased_on)})`).join('; ')}.`)
  lines.push(`[${P('co')}] Accounts: last made up to ${fmtD(acc.last_accounts && acc.last_accounts.made_up_to) || 'none filed'}${acc.last_accounts && acc.last_accounts.type ? ' (' + lab('account_type', acc.last_accounts.type) + ')' : ''}; next accounts made up to ${fmtD(acc.next_made_up_to)}, due by ${fmtD(acc.next_due)}${acc.overdue ? ' (OVERDUE)' : ''}. Confirmation statement: last made up to ${fmtD(cs.last_made_up_to)}, next due by ${fmtD(cs.next_due)}${cs.overdue ? ' (OVERDUE)' : ''}.`)
  if (p.has_insolvency_history) lines.push(`[${P('co')}] Has insolvency history.`)

  const offs = (raw.officers && raw.officers.items) || [], act = offs.filter((o) => !o.resigned_on), gone = offs.filter((o) => o.resigned_on)
  reg(P('off'), { kind: 'ch', label: 'Officers', sub: `${act.length} active, ${gone.length} former`, href: U.officers(n, '', name) })
  lines.push(`[${P('off')}] Officers: ${act.length} active, ${gone.length} former.`)
  /* Trimmed digest: every active officer, plus the 5 most recent former ones. */
  const keep = new Set([...act, ...gone.slice().sort((a, b) => String(b.resigned_on).localeCompare(String(a.resigned_on))).slice(0, 5)].slice(0, 30))
  offs.forEach((o, i) => { if (!keep.has(o)) return
    const id = P('o' + (i + 1)), oid = lastId(o.links && o.links.officer && o.links.officer.appointments && o.links.officer.appointments.replace(/\/appointments$/, ''))
    reg(id, { kind: 'ch', label: o.name, sub: lab('officer_role', o.officer_role), href: oid ? U.person(oid, o.name) : U.officers(n, '', name) })
    lines.push(`[${id}] ${lab('officer_role', o.officer_role)}: ${o.name}; appointed ${fmtD(o.appointed_on) || 'unknown'}${o.resigned_on ? '; resigned ' + fmtD(o.resigned_on) : ' (active)'}${o.occupation ? '; occupation ' + o.occupation : ''}${o.nationality ? '; nationality ' + o.nationality : ''}${o.country_of_residence ? '; lives in ' + o.country_of_residence : ''}${dob(o.date_of_birth) ? '; born ' + dob(o.date_of_birth) : ''}.`)
  })

  const pscs = (raw.psc && raw.psc.items) || []
  pscs.forEach((x, i) => {
    const id = P('p' + (i + 1)), pid = lastId(x.links && x.links.self)
    reg(id, { kind: 'ch', label: x.name, sub: 'Person with significant control', href: pid ? U.psc(pid, x.name) : U.company(n, name) })
    const reg2 = x.identification ? `; registered as ${[x.identification.legal_form, x.identification.registration_number && 'no. ' + x.identification.registration_number, x.identification.place_registered].filter(Boolean).join(', ')}` : ''
    lines.push(`[${id}] PSC (${cap(x.kind).replace(/ person with significant control/i, '')}): ${x.name}; notified ${fmtD(x.notified_on)}${x.ceased_on ? '; ceased ' + fmtD(x.ceased_on) : ' (current)'}; control: ${(x.natures_of_control || []).map((c) => (E.psc_description && E.psc_description[c]) || cap(c)).join('; ')}${reg2}.`)
  })
  if (!pscs.length) lines.push(`[${P('co')}] No persons with significant control are listed.`)

  const fil = (raw.filings && raw.filings.items) || []
  if (raw.filings && raw.filings.total_count != null) lines.push(`[${P('co')}] Filing history: ${raw.filings.total_count} filings in total; the latest ${Math.min(fil.length, 15)} are listed below (newest first).`)
  fil.slice(0, 15).forEach((f, i) => {
    const id = P('f' + (i + 1))
    reg(id, { kind: 'filing', label: f.type || 'Filing', sub: fmtD(f.date), title: filingTitle(f), href: f.links && f.links.self ? CH_WEB + f.links.self + '/document?format=pdf&download=0' : CH_WEB + '/company/' + n + '/filing-history' })
    lines.push(`[${id}] Filed ${fmtD(f.date)}: ${f.type} ${filingTitle(f)}.`)
  })

  const chg = raw.charges && !raw.charges._http ? raw.charges : null
  if (chg) {
    reg(P('chg'), { kind: 'ch', label: 'Charges', sub: `${chg.total_count || 0} registered`, href: U.charges(n, name) })
    const items = chg.items || [], latest = items[0]
    lines.push(`[${P('chg')}] Charges: ${chg.total_count || 0} in total; ${chg.unfiltered_count != null ? '' : ''}${chg.satisfied_count || 0} satisfied, ${chg.part_satisfied_count || 0} part satisfied, ${(chg.total_count || 0) - (chg.satisfied_count || 0) - (chg.part_satisfied_count || 0)} outstanding.${latest ? ` Latest created ${fmtD(latest.created_on)}${latest.persons_entitled ? ' for ' + latest.persons_entitled.map((x) => x.name).join(', ') : ''}; status ${cap(latest.status)}${latest.satisfied_on ? ' on ' + fmtD(latest.satisfied_on) : ''}.` : ''}`)
  } else lines.push(`[${P('co')}] No charges are registered.`)
  return lines.join('\n')
}

export async function pageContext(n) { const { raw } = await loadCompany(normNumber(n)); return { name: raw.profile.company_name, number: raw.profile.company_number, text: contextFrom(raw) } }

/* Client-side tool: lets the model look up a different company (e.g. "Who owns Tesco?") on Companies House. */
export const CH_TOOL = {
  name: 'companies_house',
  description: 'Look up UK companies on Companies House. action "search" finds companies by name (returns up to 5 with numbers). action "company" returns the full record (profile, officers, PSCs, recent filings, charges) for one company number, with source ids to cite. Use this for a company other than the one on the page.',
  input_schema: { type: 'object', properties: { action: { type: 'string', enum: ['search', 'company'] }, query: { type: 'string', description: 'Company name, for search' }, number: { type: 'string', description: 'Company number, for company' } }, required: ['action'] },
}
export async function runChTool(input) {
  if (input.action === 'search') {
    const r = await ch('/search/companies?items_per_page=5&q=' + encodeURIComponent(input.query || ''))
    const items = (r.items || []).slice(0, 5)
    return { label: `Searched Companies House for “${input.query}”`, text: items.length ? items.map((c) => `${c.company_number} ${c.title} (${cap(c.company_status)}, ${cap(c.company_type)}, incorporated ${fmtD(c.date_of_creation)}) ${c.address_snippet || ''}`).join('\n') : 'No matches.' }
  }
  const num = normNumber(input.number), { raw } = await loadCompany(num)
  const nm = raw.profile.company_name === raw.profile.company_name.toUpperCase() ? raw.profile.company_name.toLowerCase().replace(/\b([a-z])/g, (c) => c.toUpperCase()).replace(/\b(Plc|Llp)\b/g, (x) => x.toUpperCase()) : raw.profile.company_name
  return { label: `Read ${nm}’s Companies House record`, text: contextFrom(raw, 'x' + num + '-') }
}

export function systemPrompt(ctx) {
  return `You are Zuli's assistant, inside Zuli, a UK company and director lookup app. The user is on the page for ${ctx.name} (${ctx.number}). Today is ${fmtD(new Date().toISOString().slice(0, 10))}.

How to answer:
- Use the Companies House record below first. After every claim taken from it, add the id of the line it came from in square brackets, e.g. "Accounts are due by **30 Sep 2027** [co]". Use only ids that appear below or in companies_house tool results. Never invent ids.
- Companies House can't tell you what a company actually does, its brand, products, customers, size or news. Only for those, use web_search, once. Web facts are cited automatically, so don't add brackets to them.
- For a different UK company's officers, owners or filings, use the companies_house tool rather than the web.
- Simple filing questions (directors, owners, dates, charges, address) must be answered from the record without searching.
- British English. Be brief: two to five short sentences, or a short list. No headings, no preamble, no sign-off, no follow-up offers.
- Put every date and every figure in **bold**.
- Say "Likely" for inferences, never "Probably". A corporate PSC with 75% or more is likely the parent company.
- Never mention where the data comes from in general terms (no "according to Companies House data" disclaimers); the source chips show it.
- If the question has nothing to do with companies, say in one sentence what you can help with.

Companies House record for ${ctx.name}:
${ctx.text}`
}
