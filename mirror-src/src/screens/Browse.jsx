// Browse (Movies or TV): blurred full-screen backdrop, artwork card for the focused item, info on the right,
// poster rows underneath. Up/Down = row, Left/Right = item, OK = Details (the card expands), Back = menu.
import React, { useEffect, useRef, useState } from 'react'
import { getBrowse, peekBrowse } from '../api.js'
import { img } from '../api.js'
import { useRemote, clamp } from '../remote.js'
import { ArtCard, Crossfade, Clock, Hints, Loading, Poster, useWarm } from '../ui.jsx'

const POSTER_STEP = 144 // 120 wide + 24 gap
const ROW_H = 270

export default function Browse({ section, active, nav, start }) {
  const [error, setError] = useState('')
  // Start on the item the Home preview was showing, in whichever row holds it (first row first).
  // If no row holds it, it is put at the front of the first row so it stays selected.
  const startAt = (rs) => {
    if (!start || !rs) return { rows: rs, row: 0, col: 0 }
    for (let ri = 0; ri < rs.length; ri++) {
      const ci = rs[ri].items.findIndex((it) => it.type === start.type && it.id === start.id)
      if (ci >= 0) return { rows: rs, row: ri, col: ci }
    }
    return { rows: rs.map((r, i) => (i === 0 ? { ...r, items: [start, ...r.items] } : r)), row: 0, col: 0 }
  }
  const init = useRef(null)
  if (!init.current && peekBrowse(section)) init.current = startAt(peekBrowse(section))
  const [rows, setRows] = useState(() => init.current?.rows || null)
  const [row, setRow] = useState(() => init.current?.row || 0)
  const [cols, setCols] = useState(() => { const c = [0, 0, 0, 0]; if (init.current) c[init.current.row] = init.current.col; return c })
  const card = useRef(null)

  const load = () => {
    setError('')
    getBrowse(section).then((rs) => {
      const st = startAt(rs)
      init.current = st
      setRows(st.rows)
      setRow(st.row)
      setCols((c) => c.map((v, i) => (i === st.row ? st.col : v)))
    }).catch((e) => setError(String(e.message || e)))
  }
  useEffect(() => {
    if (!rows) load()
  }, [])

  const item = rows?.[row]?.items[cols[row]]
  useWarm(rows?.[row]?.items, cols[row])

  useRemote(active, (k) => {
    if (k === 'back') return nav.pop()
    if (!rows) return k === 'ok' && load()
    if (k === 'up') setRow((r) => clamp(r - 1, 0, rows.length - 1))
    if (k === 'down') setRow((r) => clamp(r + 1, 0, rows.length - 1))
    if (k === 'left' || k === 'right') {
      const d = k === 'left' ? -1 : 1
      setCols((c) => c.map((v, i) => (i === row ? clamp(v + d, 0, rows[row].items.length - 1) : v)))
    }
    if (k === 'ok' && item) nav.open(item, card.current)
  })

  if (!rows) return <div className="screen"><Loading error={error} onRetry={load} /></div>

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
          <div className="genres">{item.genres.join(' / ')}</div>
          <p className="overview clamp4">{item.overview}</p>
        </div>
      </div>

      <div className="rows" style={{ transform: 'translateY(' + -row * ROW_H + 'px)' }}>
        {rows.map((r, ri) => (
          <div key={r.id} className={'row' + (ri === row ? ' on' : '') + (ri < row ? ' gone' : '')} style={{ height: ROW_H }}>
            <div className="row-label">
              <span>{r.label} / {r.title}</span>
              {ri === row && <span className="count">{cols[ri] + 1} / {r.items.length}</span>}
            </div>
            <div className="rail">
              <div className="rail-in" style={{ transform: 'translateX(' + -Math.max(0, cols[ri] - 4) * POSTER_STEP + 'px)' }}>
                {r.items.map((it, ci) => (
                  <Poster key={it.type + it.id} it={it} focus={ri === row && ci === cols[ri]} lit={ri === row && ci === cols[ri]} near={Math.abs(ci - cols[ri]) <= 14 && Math.abs(ri - row) <= 1} />
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>

      <Hints items={['↑↓ Browse', 'OK Open', 'Backspace Menu']} />
    </div>
  )
}
