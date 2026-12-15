// Person: backdrop from their best-known title, large profile photo and info, and one filmography row
// mixing movies and series, sorted by popularity. Left/Right move along the row.
import React, { useEffect, useRef, useState } from 'react'
import { getPerson, img } from '../api.js'
import { useRemote, clamp } from '../remote.js'
import { Crossfade, Img, Loading, Poster } from '../ui.jsx'

const STEP = 196

export default function Person({ id, seed, active, nav }) {
  const [p, setP] = useState(null)
  const [error, setError] = useState('')
  const [col, setCol] = useState(0)
  const els = useRef({})

  const load = () => { setError(''); getPerson(id).then(setP).catch((e) => setError(String(e.message || e))) }
  useEffect(load, [id])

  const items = p ? [...(p.credits || [])].sort((x, y) => y.popularity - x.popularity) : []
  const c = Math.min(col, Math.max(0, items.length - 1))

  useRemote(active, (k) => {
    if (k === 'back') return nav.pop()
    if (!p) return k === 'ok' && error && load()
    if (k === 'left') return setCol(Math.max(0, c - 1))
    if (k === 'right') return setCol(Math.min(items.length - 1, c + 1))
    if (k === 'ok') {
      const it = items[c]
      if (it) nav.open(it, els.current[it.type + it.id])
    }
  })

  if (!p) return <div className="screen personpg"><Loading error={error} onRetry={load} /></div>
  const years = [p.born && p.born.slice(0, 4), p.died && p.died.slice(0, 4)].filter(Boolean).join(' – ')
  return (
    <div className="screen personpg">
      {p.backdrop && <Crossfade className="bg-blur" src={img(p.backdrop)} />}
      <div className="bg-shade" />
      <div className="p-head">
        <div className="p-photo"><Img src={img(p.profile)} />{!p.profile && <span className="poster-fallback">{p.name}</span>}</div>
        <div className="p-info">
          <div className="kicker">{[p.department, years, p.place].filter(Boolean).join(' · ')}</div>
          <h1>{p.name}</h1>
          <p className="overview clamp3">{p.bio || 'No biography available.'}</p>
          {p.knownFor.length > 0 && <div className="p-known">Known for {p.knownFor.slice(0, 3).map((k) => k.title).join(', ')}</div>}
        </div>
      </div>
      {items.length > 0 && (
        <div className="p-rows">
          <div className="row p-row on">
            <div className="row-label"><span>Movies &amp; series</span><span className="count">{c + 1} / {items.length}</span></div>
            <div className="rail">
              <div className="rail-in" style={{ transform: 'translateX(' + -Math.max(0, c - 5) * STEP + 'px)' }}>
                {items.map((it, ci) => Math.abs(ci - c) > 16 ? (
                  <div key={it.type + it.id} className="p-cell" />
                ) : (
                  <div key={it.type + it.id} ref={(el) => (els.current[it.type + it.id] = el)} className="p-cell">
                    <Poster it={it} lit={ci === c} focus={ci === c} near={Math.abs(ci - c) <= 12} />
                    <div className="p-role">{it.role}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
