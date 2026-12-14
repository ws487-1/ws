// Details: full backdrop + a vertical stack of three pages (Overview, Cast & details, More like this).
// Focus = one list of rows; each row has its own column. Up/Down changes row (and page), Left/Right moves in the row.
//   movie rows: actions, cast, more
//   tv rows:    actions, seasons, episodes, cast, more
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { getDetails, getSeason, img, warm } from '../api.js'
import { useRemote, clamp } from '../remote.js'
import { Crossfade, FadeImg, Hints, LateLogo, Loading, runtimeText } from '../ui.jsx'

const TABS_SHOWN = 8
const PAGES_MOVIE = ['Overview', 'Cast & details', 'More like this']
const PAGES_TV = ['Overview', 'Episodes', 'Cast & details', 'More like this']
const PAGE_OF_MOVIE = { actions: 0, cast: 1, more: 2 }
const PAGE_OF_TV = { actions: 0, seasons: 1, episodes: 1, cast: 2, more: 3 }
const EP_STEP = 164 // episode row height + gap

const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '')

export default function Details({ type, id, seed, phase = 'open', active, nav }) {
  const [d, setD] = useState(null)
  const [error, setError] = useState('')
  const [row, setRow] = useState(0)
  const [cols, setCols] = useState({ actions: 0, seasons: 0, episodes: 0, cast: 0, more: 0 })
  const [eps, setEps] = useState({}) // season number -> episodes
  const moreEls = useRef([])

  const load = () => {
    setError('')
    getDetails(type, id).then(setD).catch((e) => setError(String(e.message || e)))
  }
  useEffect(load, [type, id])

  const season = d?.seasons[cols.seasons]
  useEffect(() => {
    if (type !== 'tv' || !season || eps[season.season_number]) return
    let live = true
    const t = setTimeout(() => getSeason(id, season.season_number).then((e) => live && setEps((m) => ({ ...m, [season.season_number]: e }))).catch(() => {}), 150)
    return () => {
      live = false
      clearTimeout(t)
    }
  }, [season?.season_number])
  const episodes = (season && eps[season.season_number]) || []

  const rowIds = useMemo(() => {
    if (!d) return ['actions']
    const r = type === 'tv' ? ['actions', 'seasons', 'episodes'] : ['actions']
    if (d.cast.length) r.push('cast')
    if (d.similar.length) r.push('more')
    return r
  }, [d, type])
  const lens = { actions: 2, seasons: d?.seasons.length || 0, episodes: episodes.length, cast: d?.cast.length || 0, more: d?.similar.length || 0 }
  const cur = rowIds[row]
  useEffect(() => {
    if (cur === 'more' && d) for (const k of [0, 1, -1, 2, 3]) d.similar[cols.more + k] && warm(d.similar[cols.more + k])
  }, [cur, cols.more, d])
  const PAGES = type === 'tv' ? PAGES_TV : PAGES_MOVIE
  const page = (type === 'tv' ? PAGE_OF_TV : PAGE_OF_MOVIE)[cur]
  const ep = episodes[cols.episodes]
  const tabStart = clamp(cols.seasons - 4, 0, Math.max(0, (d?.seasons.length || 0) - TABS_SHOWN))

  const play = (e) => {
    const base = { name: 'player', backdrop: d.backdrop, title: d.title, runtime: (e?.runtime || d.runtime || 45) }
    nav.push(e ? { ...base, sub: 'S' + e.season + ' E' + e.n + ' · ' + e.name } : { ...base, sub: [d.year, runtimeText(d.runtime)].filter(Boolean).join(' · ') })
  }
  const sourcesFor = (e) => ({ name: 'sources', backdrop: d.backdrop, title: d.title, sub: e ? 'S' + e.season + ' E' + e.n + ' · ' + e.name : '', runtime: e?.runtime || d.runtime || 45 })

  useRemote(active, (k) => {
    if (k === 'back') return nav.pop()
    if (!d) return
    if (k === 'up') setRow((r) => clamp(r - 1, 0, rowIds.length - 1))
    if (k === 'down') setRow((r) => clamp(r + 1, 0, rowIds.length - 1))
    if (k === 'left' || k === 'right') {
      const dx = k === 'left' ? -1 : 1
      setCols((c) => {
        const next = { ...c, [cur]: clamp(c[cur] + dx, 0, Math.max(0, lens[cur] - 1)) }
        if (cur === 'seasons') next.episodes = 0
        return next
      })
    }
    if (k === 'ok') {
      if (cur === 'actions') cols.actions === 0 ? play(type === 'tv' ? episodes[0] : null) : nav.push(sourcesFor(type === 'tv' ? episodes[0] : null))
      if (cur === 'episodes' && ep) play(ep)
      if (cur === 'more') nav.open(d.similar[cols.more], moreEls.current[cols.more])
    }
  })

  const x = d || seed
  const tv = type === 'tv'
  if (!x) return <div className="screen"><Loading error={error} onRetry={load} /></div>
  const playLabel = tv ? 'Play' + (episodes[0] ? ' S' + episodes[0].season + ' E' + episodes[0].n : '') : 'Play'
  const meta = d
    ? tv
      ? [d.year + (d.lastYear && d.lastYear !== d.year ? ' to ' + d.lastYear : ''), d.seasonCount + (d.seasonCount === 1 ? ' season' : ' seasons'), d.cert].filter(Boolean)
      : [d.year, runtimeText(d.runtime), d.cert].filter(Boolean)
    : [x.year]
  const genres = (d ? d.genres : x.genres).join(' / ')

  return (
    <div className={'screen details ph-' + phase + (tv ? ' tv' : '') + ' page' + page + (page > 0 ? ' deep' : '')}>
      <Crossfade className="bg-full" instant src={img(x.backdrop)} />
      <div className="dt-shade dt-c" />

      <div className="pages dt-c" style={{ transform: 'translateY(' + -page * 1080 + 'px)' }}>
        {/* page 0: overview */}
        <section className="pg hero">
          {d ? (d.logo ? <LateLogo className="logo" show={phase === 'open'} src={img(d.logo)} alt={x.title} /> : <h1 className="big-title">{x.title}</h1>) : null}
          <div className="meta">
            {meta.join(' · ')}
            {d && d.rating > 0 && <span className="chip">TMDB {d.rating.toFixed(1)}</span>}
          </div>
          <div className="genres">{genres}</div>
          {d?.tagline && !tv && <div className="tagline">{d.tagline}</div>}
          <p className="overview clamp4">{x.overview}</p>
          <div className="buttons">
            <div className={'btn' + (cur === 'actions' && cols.actions === 0 ? ' on' : '')}>{playLabel}</div>
            <div className={'btn' + (cur === 'actions' && cols.actions === 1 ? ' on' : '')}>Sources</div>
          </div>

        </section>


        {/* TV only: episodes, a vertical list like Netflix */}
        {tv && (
          <section className="pg eps-pg" style={{ top: 1080 }}>
            <div className="eps-side">
              <div className="kicker">Episodes</div>
              <h2>{x.title}</h2>
              <div className="meta">{d ? d.seasonCount + (d.seasonCount === 1 ? ' season' : ' seasons') : ''}</div>
              <div className="meta sub">{season ? (episodes.length || season.episode_count) + ' episodes' : ''}</div>
            </div>
            <div className="eps-main">
              <div className="tabs">
                {d?.seasons.map((s, i) => [s, i]).slice(tabStart, tabStart + TABS_SHOWN).map(([s, i]) => (
                  <div key={s.id} className={'tab' + (i === cols.seasons ? ' sel' : '') + (cur === 'seasons' && i === cols.seasons ? ' on' : '')}>
                    {s.name && /^season/i.test(s.name) ? s.name : 'Season ' + s.season_number}
                  </div>
                ))}
              </div>
              <div className="ep-list">
                <div className="ep-list-in" style={{ transform: 'translateY(' + -Math.max(0, cols.episodes - 1) * EP_STEP + 'px)' }}>
                  {episodes.map((e, i) => {
                    const on = cur === 'episodes' && i === cols.episodes
                    return (
                      <div key={e.season + '-' + e.n} className={'ep-row' + (on ? ' on' : '')}>
                        <div className={'ep-still focusable' + (on ? ' focus' : '')}>
                          <img src={img(e.still || d.backdrop)} alt="" loading="lazy" />
                        </div>
                        <div className="ep-text">
                          <div className="ep-head">
                            <span className="ep-title"><span className="ep-num">{e.n}</span>{e.name}</span>
                            <span className="ep-run">{e.runtime ? e.runtime + 'm' : ''}</span>
                          </div>
                          <p className="ep-over clamp2">{e.overview}</p>
                        </div>
                      </div>
                    )
                  })}
                  {!episodes.length && <div className="ep-empty">Loading episodes</div>}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* cast & details */}
        <section className="pg cast-pg" style={{ top: (tv ? 2 : 1) * 1080 }}>
          {d && <img className="side-poster" src={img(d.poster)} alt="" />}
          <div className="cast-main">
            <div className="kicker">Cast &amp; details</div>
            <h2>{x.title}</h2>
            <div className="meta">{meta.join(' · ')}{genres ? ' · ' + genres : ''}</div>
            <div className="sec-label">Cast</div>
            <div className="cast-rail">
              <div className="cast-in" style={{ transform: 'translateX(' + -Math.max(0, cols.cast - 3) * 200 + 'px)' }}>
                {d?.cast.map((c, i) => (
                  <div key={c.id} className="person">
                    <div className={'face focusable round' + (cur === 'cast' && i === cols.cast ? ' focus' : '')}>
                      <img src={img(c.photo)} alt="" loading="lazy" />
                    </div>
                    <div className="pname">{c.name}</div>
                    <div className="prole">{c.role}</div>
                  </div>
                ))}
              </div>
            </div>
            <div className="sec-label">Details</div>
            <div className="grid">
              <Fact k={tv ? 'Created by' : 'Directed by'} v={d?.directors.join(', ')} />
              <Fact k="Written by" v={d?.writers.join(', ')} />
              <Fact k="Genres" v={genres} />
              <Fact k={tv ? 'Episodes run' : 'Runtime'} v={runtimeText(d?.runtime)} />
              <Fact k="Language" v={d?.language} />
              <Fact k="Status" v={d?.status} />
            </div>
          </div>
        </section>

        {/* more like this */}
        <section className="pg more-pg" style={{ top: (tv ? 3 : 2) * 1080 }}>
          <div className="kicker">More like this</div>
          <h2>{x.title}</h2>
          <div className="more-rail">
            <div className="more-in" style={{ transform: 'translateX(' + -Math.max(0, cols.more - 2) * 444 + 'px)' }}>
              {d?.similar.map((s, i) => (
                <div key={s.id} className="more-card">
                  <div ref={(el) => (moreEls.current[i] = el)} className={'more-img focusable' + (cur === 'more' && i === cols.more ? ' focus' : '')}>
                    <img src={img(s.backdrop)} alt="" loading="lazy" />
                  </div>
                  <div className="more-title">{s.title}</div>
                </div>
              ))}
            </div>
          </div>
          {d?.similar[cols.more] && (
            <div className="more-info">
              <div className="meta">{[d.similar[cols.more].year, d.similar[cols.more].rating ? '★ ' + d.similar[cols.more].rating.toFixed(1) : ''].filter(Boolean).join(' · ')}</div>
              <p className="overview clamp2">{d.similar[cols.more].overview}</p>
            </div>
          )}
        </section>
      </div>

      <div className="dt-c">
      <div className="pagebar">
        {PAGES.map((p, i) => (
          <span key={p} className={i === page ? 'on' : ''}>{p}</span>
        ))}
      </div>
      <Hints items={[page < PAGES.length - 1 ? '↓ ' + PAGES[page + 1] : '', page > 0 ? '↑ ' + PAGES[page - 1] : '', 'OK Select', 'Esc Back'].filter(Boolean)} />
      </div>
    </div>
  )
}

function Fact({ k, v }) {
  return (
    <div className="fact">
      <div className="k">{k}</div>
      <div className="v">{v || '—'}</div>
    </div>
  )
}
