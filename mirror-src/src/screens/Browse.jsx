// Browse (Movies or TV): blurred full-screen backdrop, artwork card for the focused item, info on the right,
// poster rows underneath. Up/Down = row, Left/Right = item, OK = Details (the card expands), Back = menu.
// Rows are defined in api.catalogRows and load lazily as you move down; moving right near the end of a row
// loads its next TMDB page. section 'saved' shows the saved titles as one row.
import React, { useEffect, useRef, useState } from 'react'
import { catalogRows, getRowPage, img, warm } from '../api.js'
import { useRemote, clamp } from '../remote.js'
import { ArtCard, Crossfade, Clock, Loading, Poster } from '../ui.jsx'
import { useLibrary } from '../library.js'

const POSTER_STEP = 144 // 120 wide + 24 gap
const ROW_H = 270
const LABEL = { movie: 'Movies', tv: 'TV', saved: 'Library', explore: 'Explore' }

export default function Browse({ section, active, nav, start }) {
  const lib = useLibrary()
  const savedMode = section === 'saved'
  const defs = useRef(savedMode ? [{ id: 'saved', title: 'Your list' }] : section === 'explore' ? [...catalogRows('movie').map((d) => ({ ...d, id: 'm-' + d.id, group: 'Movies' })), ...catalogRows('tv').map((d) => ({ ...d, id: 't-' + d.id, group: 'Series' }))] : catalogRows(section)).current
  const [data, setData] = useState({}) // row index -> { items, page, totalPages, loading }
  const [row, setRow] = useState(0)
  const [cols, setCols] = useState(() => defs.map(() => 0))
  const [placed, setPlaced] = useState(!start)
  const card = useRef(null)
  const pending = useRef(new Set())
  const [, setFailed] = useState(0)

  const rows = defs.map((d, i) => ({ ...d, label: d.group || LABEL[section], ...(savedMode ? { items: lib.saved } : data[i] || { items: null }) }))

  const loadRow = (i, page = 1) => {
    if (savedMode || i < 0 || i >= defs.length) return
    const key = i + ':' + page
    if (pending.current.has(key)) return
    pending.current.add(key)
    getRowPage(defs[i], page)
      .then((p) => setData((m) => {
        const prev = m[i]?.items || []
        const seen = new Set(prev.map((x) => x.type + x.id))
        const items = page === 1 ? p.items : [...prev, ...p.items.filter((x) => !seen.has(x.type + x.id))]
        return { ...m, [i]: { items, page: p.page, totalPages: p.totalPages } }
      }))
      .catch(() => { pending.current.delete(key); if (page === 1) { setData((m) => ({ ...m, [i]: m[i] || { items: [], page: 1, totalPages: 1, failed: true } })); setFailed((n) => n + 1) } })
  }

  // Rows that failed (offline / TMDB down) are retried quietly every 8s and when the connection returns.
  const retryFailed = () => { for (const k of Object.keys(data)) if (data[k].failed) loadRow(+k) }
  const retryRef = useRef(retryFailed)
  retryRef.current = retryFailed
  const anyFailed = Object.values(data).some((d) => d.failed)
  useEffect(() => {
    if (!anyFailed) return
    const again = () => retryRef.current()
    const t = setInterval(again, 8000)
    window.addEventListener('online', again)
    return () => { clearInterval(t); window.removeEventListener('online', again) }
  }, [anyFailed])

  // Lazy: the current row and the next two.
  useEffect(() => {
    for (let i = row; i <= row + 2; i++) if (!data[i]) loadRow(i)
  }, [row, data])

  // Start on the item the Home preview was showing (first row first); otherwise put it at the front of the first row.
  useEffect(() => {
    if (placed || !data[0]) return
    let target = null
    for (let ri = 0; ri < defs.length && !target; ri++) {
      const items = ri === 0 ? data[0].items : null
      const ci = items ? items.findIndex((it) => it.type === start.type && it.id === start.id) : -1
      if (ci >= 0) target = { ri, ci }
    }
    if (target) {
      setRow(target.ri)
      setCols((c) => c.map((v, i) => (i === target.ri ? target.ci : v)))
    } else if (start.poster) {
      setData((m) => ({ ...m, 0: { ...m[0], items: [start, ...m[0].items.filter((x) => !(x.type === start.type && x.id === start.id))] } }))
    }
    setPlaced(true)
  }, [placed, data[0]])

  const cur = rows[row]
  const items = cur?.items || []
  const col = Math.min(cols[row] || 0, Math.max(0, items.length - 1))
  const item = items[col]
  useEffect(() => {
    if (!items.length) return
    for (const d of [0, 1, -1, 2, -2, 3]) items[col + d] && warm(items[col + d])
  }, [items, col])

  // Page to the right when close to the end.
  useEffect(() => {
    const d = data[row]
    if (!savedMode && d && d.page < d.totalPages && col >= d.items.length - 6) loadRow(row, d.page + 1)
  }, [row, col, data])

  // Skip rows that came back empty.
  const stepRow = (dir) => {
    let n = row + dir
    while (n >= 0 && n < rows.length && rows[n].items && rows[n].items.length === 0) n += dir
    if (n < 0 || n >= rows.length) return
    setRow(n)
  }

  useRemote(active, (k) => {
    if (k === 'back') return nav.pop()
    if (k === 'up') stepRow(-1)
    if (k === 'down') stepRow(1)
    if (k === 'left' || k === 'right') {
      const d = k === 'left' ? -1 : 1
      setCols((c) => c.map((v, i) => (i === row ? clamp(col + d, 0, Math.max(0, items.length - 1)) : v)))
    }
    if (k === 'ok' && item) nav.open(item, card.current)
  })

  if (!savedMode && (!data[0] || !placed)) return <div className="screen"><Loading /></div>
  if (!savedMode && data[0]?.failed && !data[0].items.length) return <div className="screen"><Loading error="failed" onRetry={() => loadRow(0)} /></div>
  if (!savedMode && data[0] && rows.every((r) => !r.items || r.items.length === 0) && Object.keys(data).length >= defs.length) return <div className="screen"><div className="center-note"><div>Nothing to show right now</div></div></div>

  if (!item) {
    return (
      <div className="screen home empty-state">
        <div className="center-note"><div>{savedMode ? 'Your Library is empty' : 'Nothing here'}</div>{savedMode && <div className="sub">Use Save on a movie or series page.</div>}</div>
      </div>
    )
  }

  return (
    <div className="screen home">
      <Crossfade className="bg-blur" src={img(item.backdrop)} />
      <div className="bg-shade" />

      <ArtCard ref={card} item={item} />

      <div className="home-side">
        <Clock />
        <div className="info" key={item.type + item.id}>
          <h1>{item.title}</h1>
          <div className="meta">{[item.year, item.type === 'tv' ? 'TV' : 'Movie', item.rating ? '★ ' + item.rating.toFixed(1) : ''].filter(Boolean).join(' · ')}</div>
          <div className="genres">{(item.genres || []).join(' / ')}</div>
          <p className="overview clamp4">{item.overview}</p>
        </div>
      </div>

      <div className="rows" style={{ transform: 'translateY(' + -row * ROW_H + 'px)' }}>
        {rows.map((r, ri) => Math.abs(ri - row) > 3 ? <div key={r.id} className="row" style={{ height: ROW_H }} /> : (
          <div key={r.id} className={'row' + (ri === row ? ' on' : '') + (ri < row ? ' gone' : '')} style={{ height: ROW_H }}>
            <div className="row-label">
              <span>{r.label} / {r.title}</span>
              {ri === row && r.items && <span className="count">{col + 1} / {r.items.length}{r.page < r.totalPages ? '+' : ''}</span>}
            </div>
            <div className={"rail" + (Math.max(0, (ri === row ? col : cols[ri]) - 4) > 0 ? " scrolled" : "")}>
              <div className="rail-in" style={{ transform: 'translateX(' + -Math.max(0, (ri === row ? col : cols[ri]) - 4) * POSTER_STEP + 'px)' }}>
                {(r.items || []).map((it, ci) => (
                  <Poster key={it.type + it.id} it={it} focus={ri === row && ci === col} lit={ri === row && ci === col} near={Math.abs(ci - (ri === row ? col : cols[ri])) <= 14 && Math.abs(ri - row) <= 1} />
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
