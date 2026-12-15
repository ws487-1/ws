// Details: full backdrop + a vertical stack of three pages (Overview, Cast & details, More like this).
// Focus = one list of rows; each row has its own column. Up/Down changes row (and page), Left/Right moves in the row.
//   movie rows: actions, cast, more
//   tv rows:    actions, episodes, cast, more
// Actions are a vertical text list (movie: Play; TV: Play S1 E1 / Resume Sx Ey, then Episodes). Up/Down moves in it.
// Play / OK on an episode opens the Sources page; choosing a source opens the player.
// Episodes page: Up/Down = episode, Left/Right = season, OK = Sources, Back = overview.
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { getDetails, moreLikeFallback, getSeason, img, warm } from '../api.js'
import { useRemote, clamp } from '../remote.js'
import { Crossfade, FadeImg, Img, LateLogo, Loading, runtimeText } from '../ui.jsx'
import { useLibrary, toggleSaved } from '../library.js'
import { getLogo } from '../api.js'

const ML_STEP = 176

// Logo art of the focused More like this title (falls back to its title text).
function MoreLogo({ it }) {
  const [logo, setLogo] = useState(null)
  useEffect(() => {
    let live = true
    setLogo(null)
    getLogo(it.type, it.id).then((l) => live && setLogo(l || '')).catch(() => live && setLogo(''))
    return () => { live = false }
  }, [it.type, it.id])
  if (logo === null) return null
  return logo ? <img className="ml-logo" src={img(logo)} alt="" /> : <div className="ml-logo-text">{it.title}</div>
}

const TABS_SHOWN = 8
const PAGES_MOVIE = ['Overview', 'Cast & details', 'More like this']
const PAGES_TV = ['Overview', 'Episodes', 'Cast & details', 'More like this']
const PAGE_OF_MOVIE = { actions: 0, cast: 1, more: 2 }
const PAGE_OF_TV = { actions: 0, episodes: 1, cast: 2, more: 3 }
const EP_STEP = 164 // episode row height + gap

// Watch progress is not tracked by this mockup. Add an entry { season, episode } to get "Resume S2 E4" instead of "Play S1 E1".
const PROGRESS = {} // key: 'tv:<id>'

const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '')

export default function Details({ type, id, seed, phase = 'open', active, nav }) {
  const [d, setD] = useState(null)
  const [error, setError] = useState('')
  const [logoBad, setLogoBad] = useState(false)
  const [row, setRow] = useState(0)
  const [cols, setCols] = useState({ actions: 0, seasons: 0, episodes: 0, cast: 0, more: 0 })
  const prog = type === 'tv' ? PROGRESS['tv:' + id] : null
  const [eps, setEps] = useState({}) // season number -> episodes
  const moreEls = useRef([])
  const castEls = useRef([])
  const lib = useLibrary()
  const saved = lib.saved.some((x) => x.type === type && x.id === id)

  const load = () => {
    setError('')
    getDetails(type, id).then((x) => {
      setD(x)
      if (x.similar.length < 8) moreLikeFallback(x, type, x.similar).then((list) => setD((cur) => (cur && cur.id === x.id ? { ...cur, similar: list } : cur)))
    }).catch((e) => setError(String(e.message || e)))
  }
  useEffect(load, [type, id])

  const season = d?.seasons[cols.seasons]
  // first episode of the first season, for the Play label (independent of the season browsed on the Episodes page)
  const [firstEp, setFirstEp] = useState(null)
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
  useEffect(() => {
    if (type === 'tv' && d?.seasons[0] && eps[d.seasons[0].season_number]?.length) setFirstEp(eps[d.seasons[0].season_number][0])
  }, [eps, d])

  const rowIds = useMemo(() => {
    if (!d) return ['actions']
    const r = type === 'tv' ? ['actions', 'episodes'] : ['actions']
    if (d.cast.length) r.push('cast')
    if (d.similar.length) r.push('more')
    return r
  }, [d, type])
  const lens = { actions: (type === 'tv' ? 2 : 1) + 1, seasons: d?.seasons.length || 0, episodes: episodes.length, cast: d?.cast.length || 0, more: d?.similar.length || 0 }
  const cur = rowIds[row]
  useEffect(() => {
    if (cur === 'more' && d) for (const k of [0, 1, -1, 2, 3]) d.similar[cols.more + k] && warm(d.similar[cols.more + k])
  }, [cur, cols.more, d])
  const PAGES = type === 'tv' ? PAGES_TV : PAGES_MOVIE
  const page = (type === 'tv' ? PAGE_OF_TV : PAGE_OF_MOVIE)[cur]
  const ep = episodes[cols.episodes]
  const tabStart = clamp(cols.seasons - 4, 0, Math.max(0, (d?.seasons.length || 0) - TABS_SHOWN))

  const sourcesFor = (e) => ({ name: 'sources', backdrop: d.backdrop, title: d.title, sub: e ? 'S' + e.season + ' E' + e.n + ' · ' + e.name : '', runtime: e?.runtime || d.runtime || 45 })
  const goEpisodes = () => {
    const i = rowIds.indexOf('episodes')
    if (i >= 0) setRow(i)
  }
  const seasonStep = (dx) => setCols((c) => { const n = clamp(c.seasons + dx, 0, Math.max(0, (d.seasons.length || 1) - 1)); return n === c.seasons ? c : { ...c, seasons: n, episodes: 0 } })

  useRemote(active, (k) => {
    if (!d) return (k === 'back' && nav.pop()) || (k === 'ok' && error && load())
    if (k === 'back') {
      if (cur === 'episodes') return setRow(0)
      return nav.pop()
    }
    if (cur === 'actions') {
      // Down from the buttons never opens Episodes (only OK on the Episodes button does); it goes to the next section.
      // Up/Down move between the buttons (Play, [Episodes,] Save). Down from the last button goes to the next section,
      // never to Episodes (only OK on the Episodes button opens that).
      const lastBtn = lens.actions - 1
      if (k === 'down' && cols.actions < lastBtn) return setCols((c) => ({ ...c, actions: c.actions + 1 }))
      if (k === 'up') return cols.actions > 0 ? setCols((c) => ({ ...c, actions: c.actions - 1 })) : undefined
      if (k === 'down') { let n = row + 1; while (rowIds[n] === 'episodes') n++; n = Math.min(n, rowIds.length - 1); if (rowIds[n] === 'cast') setCols((c) => ({ ...c, cast: 0 })); return setRow(n) }
      if (k === 'ok') {
        if (tv && cols.actions === 1) return goEpisodes()
        if (cols.actions === (tv ? 2 : 1)) return toggleSaved(d || seed)
        return nav.push(sourcesFor(tv ? (prog ? { season: prog.season, n: prog.episode, runtime: 0 } : firstEp || episodes[0]) : null))
      }
      return
    }
    if (cur === 'episodes') {
      if (k === 'up' && cols.episodes > 0) return setCols((c) => ({ ...c, episodes: c.episodes - 1 }))
      if (k === 'down' && cols.episodes < episodes.length - 1) return setCols((c) => ({ ...c, episodes: c.episodes + 1 }))
      if (k === 'up' || k === 'down') return
      if (k === 'left' || k === 'right') return seasonStep(k === 'left' ? -1 : 1)
      if (k === 'ok' && ep) return nav.push(sourcesFor(ep))
      return
    }
    // the Episodes page is skipped when moving between sections
    if (k === 'up' || k === 'down') {
      const step = k === 'up' ? -1 : 1
      let n = row + step
      while (rowIds[n] === 'episodes') n += step
      n = clamp(n, 0, rowIds.length - 1)
      // Scrolling down into the cast row always lands on the first cast member.
      if (step === 1 && rowIds[n] === 'cast' && n !== row) setCols((c) => ({ ...c, cast: 0 }))
      return setRow(n)
    }
    if (k === 'left' || k === 'right') {
      const dx = k === 'left' ? -1 : 1
      setCols((c) => ({ ...c, [cur]: clamp(c[cur] + dx, 0, Math.max(0, lens[cur] - 1)) }))
    }
    if (k === 'ok' && cur === 'more') nav.open(d.similar[cols.more], moreEls.current[cols.more])
    if (k === 'ok' && cur === 'cast' && d.cast[cols.cast]) nav.push({ name: 'person', id: d.cast[cols.cast].id, fromEl: castEls.current[cols.cast] })
  })

  const x = d || seed
  const tv = type === 'tv'
  if (!x) return <div className="screen"><Loading error={error} onRetry={load} /></div>
  const playLabel = tv && prog ? 'Resume S' + prog.season + ' E' + prog.episode : 'Play'
  const meta = d
    ? tv
      ? [d.year + (d.lastYear && d.lastYear !== d.year ? ' to ' + d.lastYear : ''), d.seasonCount + (d.seasonCount === 1 ? ' season' : ' seasons'), d.cert].filter(Boolean)
      : [d.year, runtimeText(d.runtime), d.cert].filter(Boolean)
    : [x.year]
  const genres = (d ? d.genres : x.genres).join(' / ')

  return (
    <div className={'screen details ph-' + phase + (tv ? ' tv' : '') + ' page' + page + (page > 0 ? ' deep' : '')}>
      <Crossfade className="bg-full" instant src={img(x.backdrop || x.poster)} />
      <div className="dt-shade dt-c" />

      <div className="pages dt-c" style={{ transform: 'translateY(' + -page * 1080 + 'px)' }}>
        {/* page 0: overview */}
        <section className="pg hero">
          {d ? (d.logo && !logoBad ? <LateLogo className="logo" show={phase === 'open'} src={img(d.logo)} alt={x.title} onError={() => setLogoBad(true)} /> : <h1 className="big-title">{x.title}</h1>) : null}
          <div className="meta">
            {meta.join(' · ')}
            {d && d.rating > 0 && <span className="chip">TMDB {d.rating.toFixed(1)}</span>}
            {saved && <span className="saved-mark">In Library</span>}
          </div>
          <div className="genres">{genres}</div>
          {d?.tagline && !tv && <div className="tagline">{d.tagline}</div>}
          <p className="overview clamp4">{x.overview}</p>
          <div className="tbtns">
            <div className={'tbtn' + (cur === 'actions' && cols.actions === 0 ? ' on' : '')}><span>{playLabel}</span></div>
            {tv && <div className={'tbtn' + (cur === 'actions' && cols.actions === 1 ? ' on' : '')}><span>Episodes</span></div>}
            <div className={'tbtn' + (cur === 'actions' && cols.actions === (tv ? 2 : 1) ? ' on' : '')}><span>{saved ? 'In Library' : 'Save'}</span></div>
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
                        <div className="ep-still">
                          <Img src={img(e.still || d.backdrop)} loading="lazy" />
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
          {d && d.poster && <Img className="side-poster" src={img(d.poster)} />}
          <div className="cast-main">
            <div className="kicker">Cast &amp; details</div>
            <h2>{x.title}</h2>
            <div className="meta">{meta.join(' · ')}{genres ? ' · ' + genres : ''}</div>
            <div className="sec-label">Cast</div>
            <div className="cast-rail">
              <div className="cast-in" style={{ transform: 'translateX(' + -Math.max(0, cols.cast - 3) * 200 + 'px)' }}>
                {d?.cast.map((c, i) => (
                  <div key={c.id} className="person">
                    <div ref={(el) => (castEls.current[i] = el)} className={'face focusable round' + (cur === 'cast' && i === cols.cast ? ' focus' : '')}>
                      <Img src={img(c.photo)} loading="lazy" />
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

        {/* more like this: a rail of portrait posters along the top, the focused title's backdrop below (Home-like) */}
        <section className="pg more-pg" style={{ top: (tv ? 3 : 2) * 1080 }}>
          <div className="ml-head">
            <div className="kicker">More like this</div>
            <h2>{x.title}</h2>
          </div>
          <div className="ml-rail">
            <div className="ml-in" style={{ transform: 'translateX(' + -Math.max(0, cols.more - 4) * ML_STEP + 'px)' }}>
              {d?.similar.map((s, i) => (
                <div key={s.type + s.id} ref={(el) => (moreEls.current[i] = el)} className={'ml-poster poster focusable' + (cur === 'more' && i === cols.more ? ' lit focus' : '')}>
                  <Img src={img(s.poster)} loading="lazy" />
                </div>
              ))}
            </div>
          </div>
          {d?.similar[cols.more] && (
            <div className="ml-stage">
              <Crossfade className="ml-bg" src={img(d.similar[cols.more].backdrop)} />
              <div className="ml-shade" />
              <MoreLogo it={d.similar[cols.more]} />
              <div className="ml-info" key={d.similar[cols.more].type + d.similar[cols.more].id}>
                <div className="ml-title">{d.similar[cols.more].title}</div>
                <div className="meta">{[d.similar[cols.more].year, d.similar[cols.more].rating ? '★ ' + d.similar[cols.more].rating.toFixed(1) : '', (d.similar[cols.more].genres || []).slice(0, 3).join(', ')].filter(Boolean).join(' · ')}</div>
                <p className="overview clamp2">{d.similar[cols.more].overview}</p>
              </div>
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
