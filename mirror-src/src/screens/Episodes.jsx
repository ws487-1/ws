// Episode selector (round 7, point 1): its own screen, opened only with OK on the Episodes button of a series.
// It fades in over Details with the standard screen fade; Back fades it out back to Details.
// Up/Down = episode, Left/Right = season, OK = Sources.
import React, { useEffect, useState } from 'react'
import { getDetails, getSeason, img } from '../api.js'
import { useRemote, clamp } from '../remote.js'
import { Crossfade, Img } from '../ui.jsx'

const TABS_SHOWN = 8
const EP_STEP = 164

export default function Episodes({ type, id, seed, active, nav }) {
  const [d, setD] = useState(null)
  const [eps, setEps] = useState({})
  const [si, setSi] = useState(0)
  const [ei, setEi] = useState(0)
  useEffect(() => {
    let live = true
    getDetails(type, id).then((x) => live && setD(x)).catch(() => {})
    return () => { live = false }
  }, [type, id])
  const season = d?.seasons[si]
  useEffect(() => {
    if (!season || eps[season.season_number]) return
    let live = true
    getSeason(id, season.season_number).then((e) => live && setEps((m) => ({ ...m, [season.season_number]: e }))).catch(() => {})
    return () => { live = false }
  }, [season?.season_number])
  const episodes = (season && eps[season.season_number]) || []
  const cur = Math.min(ei, Math.max(0, episodes.length - 1))
  const ep = episodes[cur]
  const tabStart = clamp(si - 4, 0, Math.max(0, (d?.seasons.length || 0) - TABS_SHOWN))
  const x = d || seed

  useRemote(active, (k) => {
    if (k === 'back') return nav.pop()
    if (!d) return
    if (k === 'up' && cur > 0) return setEi(cur - 1)
    if (k === 'down' && cur < episodes.length - 1) return setEi(cur + 1)
    if (k === 'left' || k === 'right') {
      const n = clamp(si + (k === 'left' ? -1 : 1), 0, Math.max(0, d.seasons.length - 1))
      if (n !== si) { setSi(n); setEi(0) }
      return
    }
    if (k === 'ok' && ep) return nav.push({ name: 'sources', backdrop: d.backdrop, title: d.title, sub: 'S' + ep.season + ' E' + ep.n + ' · ' + ep.name, runtime: ep.runtime || d.runtime || 45 })
  })

  return (
    <div className="screen details episodes-screen deep">
      <Crossfade className="bg-full" instant src={img(x.backdrop || x.poster)} />
      <div className="dt-shade" />
      <div className="eps-side">
        <div className="kicker">Episodes</div>
        <h2>{x.title}</h2>
        <div className="meta">{d ? d.seasonCount + (d.seasonCount === 1 ? ' season' : ' seasons') : ''}</div>
        <div className="meta sub">{season ? (episodes.length || season.episode_count) + ' episodes' : ''}</div>
      </div>
      <div className="eps-main">
        <div className="tabs">
          {d?.seasons.map((s, i) => [s, i]).slice(tabStart, tabStart + TABS_SHOWN).map(([s, i]) => (
            <div key={s.id} className={'tab' + (i === si ? ' sel' : '')}>
              {s.name && /^season/i.test(s.name) ? s.name : 'Season ' + s.season_number}
            </div>
          ))}
        </div>
        <div className="ep-list">
          <div className="ep-list-in" style={{ transform: 'translateY(' + -Math.max(0, cur - 1) * EP_STEP + 'px)' }}>
            {episodes.map((e, i) => (
              <div key={e.season + '-' + e.n} className={'ep-row' + (i === cur ? ' on' : '')}>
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
            ))}
            {!episodes.length && <div className="ep-empty">Loading episodes</div>}
          </div>
        </div>
      </div>
    </div>
  )
}
