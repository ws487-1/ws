// @ts-nocheck
/* Tiny, safe renderer for the assistant's replies: paragraphs, "- " lists, **bold**, and [id] source markers. No HTML
   from the model is ever injected. */
import { Fragment } from 'react'

const MARK = /\[((?:x[A-Z0-9]{8}-)?(?:co|off|chg|o\d+|p\d+|f\d+))\]/g
/* Inline pieces of one line: bold runs and markers. mark(id) returns the marker element (or null for unknown ids). */
function inline(s, mark, k) {
  const out = [], re = /\*\*(.+?)\*\*|\[((?:x[A-Z0-9]{8}-)?(?:co|off|chg|o\d+|p\d+|f\d+))\]|\[([^\]]+)\]\((https?:[^)\s]+)\)/g
  let last = 0, m, i = 0
  while ((m = re.exec(s))) {
    if (m.index > last) out.push(s.slice(last, m.index))
    if (m[1] != null) out.push(<b key={k + 'b' + i++} className="font-semibold">{inline(m[1], mark, k + 'i' + i)}</b>)
    else if (m[2] != null) out.push(<Fragment key={k + 'm' + i++}>{mark(m[2])}</Fragment>)
    else out.push(<a key={k + 'l' + i++} href={m[4]} target="_blank" rel="noreferrer" className="underline underline-offset-2">{m[3]}</a>)
    last = re.lastIndex
  }
  if (last < s.length) out.push(s.slice(last))
  return out
}
/* Strip a stray space before markers and before punctuation that follows them. */
const tidy = (t) => t.replace(/\s+(\[(?:x[A-Z0-9]{8}-)?(?:co|off|chg|o\d+|p\d+|f\d+)\])/g, '$1').replace(/^#{1,6}\s+/gm, '')

export function Md({ text, mark, tail = null }) {
  const lines = tidy(text).split('\n'), blocks = []
  let list = null, para = []
  const flushP = () => { if (para.length) { blocks.push({ t: 'p', lines: para }); para = [] } }
  const flushL = () => { if (list) { blocks.push({ t: 'ul', items: list }); list = null } }
  for (const raw of lines) {
    const l = raw.trimEnd(), li = /^\s*(?:[-*•]|\d+[.)])\s+(.*)$/.exec(l)
    if (li) { flushP(); (list = list || []).push(li[1]); continue }
    if (!l.trim()) { flushP(); flushL(); continue }
    flushL(); para.push(l)
  }
  flushP(); flushL()
  return <>{blocks.map((b, bi) => {
    const last = bi === blocks.length - 1
    if (b.t === 'ul') return <ul key={bi} className="zc-ul">{b.items.map((it, j) => <li key={j}>{inline(it, mark, bi + '.' + j)}{last && j === b.items.length - 1 ? tail : null}</li>)}</ul>
    return <p key={bi}>{b.lines.map((l, j) => <Fragment key={j}>{j ? <br /> : null}{inline(l, mark, bi + '.' + j)}</Fragment>)}{last ? tail : null}</p>
  })}</>
}
export const markerIds = (text) => { const ids = []; let m; MARK.lastIndex = 0; while ((m = MARK.exec(text))) if (!ids.includes(m[1])) ids.push(m[1]); return ids }
