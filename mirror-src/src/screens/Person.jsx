// Person: backdrop from their best-known title, profile photo, bio, and filmography as Movies and TV rows.
// Left/Right move in a row, Up/Down change row. The sort toggle is the last row: OK switches Popular / Newest.
import React, { useEffect, useRef, useState } from 'react'
import { getPerson, img } from '../api.js'
import { useRemote, clamp } from '../remote.js'
import { Crossfade, Img, Loading, Poster } from '../ui.jsx'

const STEP = 180

export default function Person({ id, seed, active, nav }) {
  const [p, setP] = useState(null)
  const [error, setError] = useState('')
  const [sort, setSort] = useState('popular')
  const [row, setRow] = useState(0)
  const [cols, setCols] = useState([0, 0])
  const els = useRef({})

  const load = () => { setError(''); getPerson(id).then(setP).catch((e) => setError(String(e.message || e))) }
  useEffect(load, [id])

  const sorter = (a, b) => (sort === 'popular' ? b.popularity - a.popularity : (b.date || '').localeCompare(a.date || ''))
  const movies = p ? [...p.movies].sort(sorter) : []
  const tv = p ? [...p.tv].sort(sorter) : []
  const rows = []
  if (movies.length) rows.push({ id: 'movie', title: 'Movies', items: movies })
  if (tv.length) rows.push({ id: 'tv', title: 'TV', items: tv })
  rows.push({ id: 'sort', title: 'Sort' })
  const cur = rows[Math.min(row, rows.length - 1)]

  useRemote(active, (k) => {
    if (k === 'back') return nav.pop()
    if (!p) return k === 'ok' && error && load()
    const r = Math.min(row, rows.length - 1)
    if (k === 'up') return setRow(clamp(r - 1, 0, rows.length - 1))
    if (k === 'down') return setRow(clamp(r + 1, 0, rows.length - 1))
    if (cur.id === 'sort') {
      if (k === 'left' || k === 'right' || k === 'ok') setSort((s) => (s === 'popular' ? 'newest' : 'popular'))
      return
    }
    const ri = rows.indexOf(cur)
    if (k === 'left' || k === 'right') {
      const d = k === 'left' ? -1 : 1
      setCols((c) => c.map((v, i) => (i === ri ? clamp(v + d, 0, cur.items.length - 1) : v)))
    }
    if (k === 'ok') {
      const it = cur.items[cols[ri]]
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
      <div className="p-rows">
        {rows.map((r, ri) => {
          const on = r === cur
          if (r.id === 'sort') return (
            <div key="sort" className={'p-sort' + (on ? ' on' : '')}>
              <span className={sort === 'popular' ? 'sel' : ''}>Popular</span>
              <span className={sort === 'newest' ? 'sel' : ''}>Newest</span>
            </div>
          )
          const c = Math.min(cols[ri] || 0, r.items.length - 1)
          return (
            <div key={r.id} className={'row p-row' + (on ? ' on' : '')}>
              <div className="row-label"><span>{r.title}</span>{on && <span className="count">{c + 1} / {r.items.length}</span>}</div>
              <div className="rail">
                <div className="rail-in" style={{ transform: 'translateX(' + -Math.max(0, c - 5) * STEP + 'px)' }}>
                  {r.items.map((it, ci) => Math.abs(ci - c) > 16 ? (
                    <div key={it.type + it.id} className="p-cell" />
                  ) : (
                    <div key={it.type + it.id} ref={(el) => (els.current[it.type + it.id] = el)} className="p-cell">
                      <Poster it={it} lit={on && ci === c} focus={on && ci === c} near={Math.abs(ci - c) <= 12} />
                      <div className="p-role">{it.role}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
