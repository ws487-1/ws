// Home: blurred full-screen backdrop, big artwork for the focused item, info on the right,
// poster rows underneath. Up/Down changes row, Left/Right moves along it, Enter opens Details.
import React, { useEffect, useMemo, useState } from 'react'
import { getHome, getLogo, img } from '../api.js'
import { useRemote, clamp } from '../remote.js'
import { Crossfade, FadeImg, Clock, Hints, Loading } from '../ui.jsx'

const POSTER_STEP = 184 // 160 wide + 24 gap
const ROW_H = 330

export default function Home({ active, visible, nav }) {
  const [rows, setRows] = useState(null)
  const [error, setError] = useState('')
  const [row, setRow] = useState(0)
  const [cols, setCols] = useState([0, 0, 0, 0])
  const [logo, setLogo] = useState(null)

  const load = () => {
    setError('')
    getHome().then(setRows).catch((e) => setError(String(e.message || e)))
  }
  useEffect(load, [])

  const item = rows?.[row]?.items[cols[row]]

  useRemote(active && !!rows, (k) => {
    if (k === 'up') setRow((r) => clamp(r - 1, 0, rows.length - 1))
    if (k === 'down') setRow((r) => clamp(r + 1, 0, rows.length - 1))
    if (k === 'left' || k === 'right') {
      const d = k === 'left' ? -1 : 1
      setCols((c) => c.map((v, i) => (i === row ? clamp(v + d, 0, rows[row].items.length - 1) : v)))
    }
    if (k === 'ok' && item) nav.push({ name: 'details', type: item.type, id: item.id, seed: item })
  })

  // Title logo for the focused item, after a short pause so fast scrolling doesn't fire requests.
  useEffect(() => {
    setLogo(null)
    if (!item) return
    let live = true
    const t = setTimeout(() => getLogo(item.type, item.id).then((p) => live && setLogo(p)).catch(() => {}), 250)
    return () => {
      live = false
      clearTimeout(t)
    }
  }, [item?.id, item?.type])

  if (!rows) return <div className="screen"><Loading error={error} onRetry={load} /></div>

  return (
    <div className="screen home">
      <Crossfade className="bg-blur" src={img('w780', item.backdrop)} />
      <div className="bg-shade" />

      <div className="home-art">
        <Crossfade src={img('w1280', item.backdrop)} />
        <div className="art-shade" />
        {logo && <FadeImg key={logo} className="art-logo" src={img('w500', logo)} alt={item.title} />}
      </div>

      <div className="home-side">
        <Clock />
        <div className="info" key={item.type + item.id}>
          <h1>{item.title}</h1>
          <div className="meta">{[item.year, item.type === 'tv' ? 'TV' : 'Film', item.rating ? '★ ' + item.rating.toFixed(1) : ''].filter(Boolean).join(' · ')}</div>
          <div className="genres">{item.genres.join(' / ')}</div>
          <p className="overview clamp4">{item.overview}</p>
        </div>
      </div>

      <div className="rows" style={{ transform: 'translateY(' + -row * ROW_H + 'px)' }}>
        {rows.map((r, ri) => (
          <div key={r.id} className={'row' + (ri === row ? ' on' : '') + (ri < row ? ' gone' : '')} style={{ height: ROW_H }}>
            <div className="row-label">
              <span>{r.title}</span>
              {ri === row && <span className="count">{cols[ri] + 1} / {r.items.length}</span>}
            </div>
            <div className="rail">
              <div className="rail-in" style={{ transform: 'translateX(' + -Math.max(0, cols[ri] - 2) * POSTER_STEP + 'px)' }}>
                {r.items.map((it, ci) => (
                  <div key={it.type + it.id} className={'poster focusable' + (ri === row && ci === cols[ri] ? ' focus' : '')}>
                    <img src={img('w342', it.poster)} alt="" loading="lazy" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>

      <Hints items={['↑↓ Browse', 'OK Open']} />
    </div>
  )
}
