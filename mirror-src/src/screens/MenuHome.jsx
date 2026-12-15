// Home (the app's entry screen): clock + vertical main menu on the right, the featured artwork card of the
// selected section on the left, a preview rail of that section underneath.
// Up/Down = menu item. Right = move into the preview rail (Left at the first poster goes back). OK on a menu item
// opens that section; OK on a poster opens its Details (the card expands).
import React, { useEffect, useRef, useState } from 'react'
import { getBrowse, peekBrowse } from '../api.js'
import { img } from '../api.js'
import { useRemote, clamp } from '../remote.js'
import { ArtCard, Crossfade, Clock, Loading, Poster, useWarm } from '../ui.jsx'

const POSTER_STEP = 156
const FEATURED = 6 // the card cycles through this many items while the menu has focus

const MENU = [
  { id: 'movie', label: 'Movies', preview: 'movie' },
  { id: 'tv', label: 'TV', preview: 'tv' },
  { id: 'search', label: 'Search', preview: 'all' },
  { id: 'saved', label: 'Library', preview: 'all' },
  { id: 'settings', label: 'Settings', preview: 'all' },
]

export default function MenuHome({ active, nav, greet = 'done' }) {
  const [data, setData] = useState(() => (peekBrowse('movie') && peekBrowse('tv') && peekBrowse('all') ? { movie: peekBrowse('movie'), tv: peekBrowse('tv'), all: peekBrowse('all') } : null))
  const [error, setError] = useState('')
  const [sel, setSel] = useState(0)
  const [inRail, setInRail] = useState(false)
  const [col, setCol] = useState(0)
  const [feat, setFeat] = useState(0)
  const card = useRef(null)

  const load = () => {
    setError('')
    Promise.all([getBrowse('movie'), getBrowse('tv'), getBrowse('all')])
      .then(([movie, tv, all]) => setData({ movie, tv, all }))
      .catch((e) => setError(String(e.message || e)))
  }
  useEffect(() => {
    if (!data) load()
  }, [])

  const m = MENU[sel]
  const rowDef = data?.[m.preview][0]
  const items = rowDef?.items
  const shown = items && (inRail ? items[col] : items[feat % Math.min(FEATURED, items.length)])
  useWarm(items, inRail ? col : feat)

  // Slowly cycle the featured artwork while the menu has focus.
  useEffect(() => {
    // The rotation only starts once the greeting (and the fade into Home) has finished.
    if (inRail || !items || greet !== 'done') return
    const t = setInterval(() => setFeat((f) => f + 1), 14000)
    return () => clearInterval(t)
  }, [inRail, sel, !!items, greet])

  useRemote(active, (k) => {
    if (!data) return k === 'ok' && load()
    if (!inRail) {
      if (k === 'up') { setSel((s) => clamp(s - 1, 0, MENU.length - 1)); setFeat(0) }
      if (k === 'down') { setSel((s) => clamp(s + 1, 0, MENU.length - 1)); setFeat(0) }
      // Left or Right from a menu button moves focus to the poster whose backdrop is featured.
      if (k === 'right' || k === 'left') { setCol(clamp(feat % Math.min(FEATURED, items.length), 0, items.length - 1)); setInRail(true) }
      if (k === 'ok') {
        if (m.id === 'movie' || m.id === 'tv') nav.push({ name: 'browse', section: m.id, start: shown, fromMenu: !inRail })
        else if (m.id === 'search') nav.push({ name: 'search' })
        else if (m.id === 'saved') nav.push({ name: 'browse', section: 'saved' })
        else nav.push({ name: 'settings' })
      }
    } else {
      if (k === 'up' || k === 'back') { setFeat(col % Math.min(FEATURED, items.length)); setInRail(false) }
      if (k === 'left') col === 0 ? (setFeat(0), setInRail(false)) : setCol((c) => c - 1)
      if (k === 'right') setCol((c) => clamp(c + 1, 0, items.length - 1))
      if (k === 'ok') nav.open(items[col], card.current)
    }
  })

  if (!data) return <div className="screen"><Loading error={error} onRetry={load} /></div>

  return (
    <div className={"screen home menu-home greet-" + greet}>
      <Crossfade className="bg-blur" src={img(shown.backdrop)} />
      <div className="bg-shade" />

      <ArtCard ref={card} item={shown} />

      <div className="home-side">
        <Clock />
        <div className="menu">
          {MENU.map((it, i) => (
            <div key={it.id} className={'menu-item' + (i === sel ? (inRail ? ' cur' : ' on') : '')}>{it.label}</div>
          ))}
        </div>
      </div>

      <div className="rows">
        <div className="row on" style={{ height: 270 }}>
          <div className="row-label">
            <span>{m.id === 'movie' || m.id === 'tv' ? (rowDef.label === 'Mirror' ? m.label : rowDef.label) + ' / ' + rowDef.title + ' this week' : ''}</span>
            {inRail && <span className="count">{col + 1} / {items.length}</span>}
          </div>
          <div className={"rail" + ((inRail ? Math.max(0, col - 4) : 0) > 0 ? " scrolled" : "")}>
            <div className="rail-in" style={{ transform: 'translateX(' + -(inRail ? Math.max(0, col - 4) : 0) * POSTER_STEP + 'px)' }}>
              {items.map((it, ci) => (
                <Poster key={it.type + it.id} it={it} focus={inRail && ci === col} lit={it === shown} near={Math.abs(ci - (inRail ? col : 0)) <= 14} />
              ))}
            </div>
          </div>
        </div>
      </div>


    </div>
  )
}
