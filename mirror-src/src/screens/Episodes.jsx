// Episode selector (round 7, point 1): its own screen, opened only with OK on the Episodes button of a series.
// It fades in over Details with the standard screen fade; Back fades it out back to Details.
// Round 8: vertical expanded list (concept E3). Up/Down = episode, Left/Right = season, OK = Sources.
// The focused episode is a large still with its title block to the right; the others are small stills with a muted
// number and title. Every row has a focus amount (0 = small, 1 = large) driven by a slightly bouncy spring, so the new
// focus grows while the old one shrinks at the same time, and a key pressed mid-animation just moves the targets.
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { getDetails, getSeason, img, preload } from '../api.js'
import { useRemote, clamp } from '../remote.js'
import { Crossfade, Img } from '../ui.jsx'

// Watch progress is not tracked by this mockup (same as Details). Key 'tv:<id>', value e.g.
// { watched: [[1, 1], [1, 2]], progress: { '1-4': 0.62 } }  -> watched: full thin line, progress: part-filled line.
const EP_PROGRESS = {}

// Geometry from the E3 mockup (1920x1080).
const SX = 760 // stills left edge
const SW = 300, SH = 168.75 // small still
const LW = 640, LH = 360 // large (focused) still
const GROW = LW / SW
const GAP = 18, GAP_F = 22 // gap under a small row / under the focused row
const FT = 524 // top of the focused still (it stays here while scrolling)
const TEXT_GAP = 40
const SEASON_TOP = 90 // season switcher top (mockup)

// Spring: underdamped, ~5% overshoot, settled in ~0.55 s.
const K = 190, C = 19.6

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
  const x = d || seed
  const sn = season?.season_number
  const wp = EP_PROGRESS['tv:' + id] || null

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

  // Warm every still of the season so a growing still never pops in.
  useEffect(() => { episodes.forEach((e) => preload(img(e.still || d?.backdrop))) }, [episodes, d?.backdrop])

  // ---------- animation ----------
  const listRef = useRef(null)
  const A = useRef({ rows: [], listY: null, listV: 0, raf: 0, last: 0, season: null, n: 0 })
  const curRef = useRef(cur)
  curRef.current = cur

  const layout = (rows, listY, seasonY) => {
    const n = rows.length
    const h = rows.map((r) => SH + (LH - SH) * r.f)
    const top = []
    let y = 0
    for (let i = 0; i < n; i++) { top.push(y); y += h[i] + GAP + (GAP_F - GAP) * rows[i].f }
    const c = curRef.current
    // Anchor: keep the point of the focused row that stays put. The row centre stays put, so a row grows and shrinks around its centre.
    const anchorContent = n ? top[c] + h[c] / 2 : 0
    const target = FT + LH / 2 - anchorContent
    if (A.current.listY === null) { A.current.listY = target; A.current.listV = 0 }
    return { h, top, target, total: y }
  }

  const paint = () => {
    const a = A.current
    const list = listRef.current
    if (!list) return
    const els = list.children
    const { h, top } = layout(a.rows)
    for (let i = 0; i < a.rows.length && i < els.length; i++) {
      const r = a.rows[i]
      const f = r.f
      const fc = clamp(f, 0, 1)
      const el = els[i]
      const w = SW + (LW - SW) * f
      el.style.transform = 'translate3d(0,' + (a.listY + top[i]).toFixed(2) + 'px,0)'
      const st = el.firstElementChild
      st.style.width = w.toFixed(2) + 'px'
      st.style.height = h[i].toFixed(2) + 'px'
      st.style.filter = 'brightness(' + (0.9 + 0.16 * fc).toFixed(3) + ')'
      st.style.boxShadow = '0 ' + (10 * fc).toFixed(1) + 'px ' + (34 * fc).toFixed(1) + 'px rgba(0,0,0,' + (0.45 * fc).toFixed(3) + '), 0 ' + (6 * fc).toFixed(1) + 'px ' + (16 * fc).toFixed(1) + 'px rgba(255,255,255,' + (0.09 * fc).toFixed(3) + ')'
      const sm = el.children[1], lg = el.children[2]
      const tx = SX + w + TEXT_GAP
      // Small label: fades out early as the row grows (and back in late as it shrinks).
      const so = 1 - clamp(fc / 0.45, 0, 1)
      sm.style.opacity = so.toFixed(3)
      sm.style.transform = 'translate3d(' + tx.toFixed(2) + 'px,' + (h[i] / 2).toFixed(2) + 'px,0) translateY(-50%)'
      sm.style.visibility = so < 0.005 ? 'hidden' : 'visible'
      // Title block: fades in and slides in from the left as the row grows; the reverse as it shrinks.
      const lo = clamp((fc - 0.35) / 0.65, 0, 1)
      lg.style.opacity = (lo * lo * (3 - 2 * lo)).toFixed(3)
      lg.style.transform = 'translate3d(' + (tx - 22 * (1 - lo)).toFixed(2) + 'px,' + (70 * h[i] / LH).toFixed(2) + 'px,0)'
      lg.style.visibility = lo < 0.005 ? 'hidden' : 'visible'
    }
    
  }

  const tick = (now) => {
    const a = A.current
    const dt = Math.min(0.032, (now - a.last) / 1000 || 0.016)
    a.last = now
    const c = curRef.current
    let busy = false
    const spring = (p, v, t, k = K, cc = C) => {
      // substeps for stability
      const steps = 2, h = dt / steps
      for (let s = 0; s < steps; s++) { v += (-k * (p - t) - cc * v) * h; p += v * h }
      return [p, v]
    }
    a.rows.forEach((r, i) => {
      const t = i === c ? 1 : 0
      ;[r.f, r.v] = spring(r.f, r.v, t)
      if (Math.abs(r.f - t) < 0.0015 && Math.abs(r.v) < 0.02) { r.f = t; r.v = 0 } else busy = true
    })
    const { target, top } = layout(a.rows)
    // List glide: critically damped, follows the focused row's resting place.
    ;[a.listY, a.listV] = spring(a.listY, a.listV, target, 170, 26.1)
    if (Math.abs(a.listY - target) < 0.15 && Math.abs(a.listV) < 2) { a.listY = target; a.listV = 0 } else busy = true
    paint()
    a.raf = busy ? requestAnimationFrame(tick) : 0
  }
  const kick = () => {
    const a = A.current
    if (!a.raf) { a.last = performance.now(); a.raf = requestAnimationFrame(tick) }
  }

  useLayoutEffect(() => {
    const a = A.current
    const n = episodes.length
    const fresh = a.season !== sn || a.n !== n
    if (fresh) {
      a.season = sn; a.n = n
      a.rows = episodes.map((_, i) => ({ f: i === cur ? 1 : 0, v: 0 }))
      a.listY = null;       const { target, top } = layout(a.rows, true)
      a.listY = target
      if (a.raf) { cancelAnimationFrame(a.raf); a.raf = 0 }
      paint()
    } else kick()
  })
  useEffect(() => () => { if (A.current.raf) cancelAnimationFrame(A.current.raf) }, [])

  const stateOf = (e) => {
    if (!wp) return null
    if ((wp.watched || []).some(([s, n]) => s === e.season && n === e.n)) return { full: true, p: 1 }
    const p = wp.progress?.[e.season + '-' + e.n]
    return p ? { full: false, p } : null
  }

  const bg = ep?.still || x.backdrop || x.poster
  return (
    <div className="screen details episodes-screen deep e3">
      <Crossfade className="bg-full" instant src={img(bg)} />
      <div className="dt-shade" />
      <div className="e3-side">
        {d?.logo ? <Img className="e3-logo" src={img(d.logo)} /> : <h2>{x.title}</h2>}
        <div className="e3-seasons-count">{d ? d.seasonCount + (d.seasonCount === 1 ? ' season' : ' seasons') : ''}</div>
      </div>
      <div className="e3-seasons">
        {d?.seasons.map((s, i) => (
          <span key={s.id} className={'e3-season' + (i === si ? ' sel' : '')}>
            {s.name && /^season/i.test(s.name) ? s.name : 'Season ' + s.season_number}
          </span>
        ))}
      </div>
      <div className="e3-list" key={sn}>
        <div className="e3-rows" ref={listRef}>
          {episodes.map((e) => {
            const s = stateOf(e)
            return (
              <div key={e.season + '-' + e.n} className="e3-row">
                <div className="e3-still">
                  <Img src={img(e.still || d.backdrop)} />
                  {s && <div className="e3-line"><div style={{ width: (s.full ? 100 : s.p * 100) + '%' }} /></div>}
                </div>
                <div className="e3-sm"><span className="e3-n">{e.n}</span><span className="e3-t">{e.name}</span></div>
                <div className="e3-lg">
                  <div className="e3-k">Episode {e.n}</div>
                  <div className="e3-title">{e.name}</div>
                  {e.runtime ? <div className="e3-run">{e.runtime}m</div> : null}
                </div>
              </div>
            )
          })}
        </div>
        {!episodes.length && <div className="ep-empty">Loading episodes</div>}
      </div>
      <div className="e3-fade-t" />
      <div className="e3-fade-b" />
    </div>
  )
}
