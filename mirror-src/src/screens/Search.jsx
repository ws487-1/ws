// Search: on-screen keyboard on the left, results on the right.
// Keyboard: arrows move, OK types the key. Right from the keyboard's right edge (or Down from its bottom) goes to results.
// Results: Left/Right move, Up/Down change row (results / recent searches), Left at the first result goes back to the keyboard.
// A physical keyboard also types. Backspace deletes a character while the keyboard has focus; otherwise it goes back.
import React, { useEffect, useRef, useState } from 'react'
import { searchMulti, getTrendingAll, img } from '../api.js'
import { useRemote, clamp } from '../remote.js'
import { Crossfade, Img, Poster } from '../ui.jsx'
import { useLibrary, addRecent } from '../library.js'
import { play } from '../sound.js'

const KEYS = [
  ['a', 'b', 'c', 'd', 'e', 'f'],
  ['g', 'h', 'i', 'j', 'k', 'l'],
  ['m', 'n', 'o', 'p', 'q', 'r'],
  ['s', 't', 'u', 'v', 'w', 'x'],
  ['y', 'z', '1', '2', '3', '4'],
  ['5', '6', '7', '8', '9', '0'],
  ['space', 'delete', 'clear'],
]
const KEY_LABEL = { space: 'Space', delete: 'Delete', clear: 'Clear' }
const keyLen = (r) => KEYS[r].length

export default function Search({ active, nav }) {
  const lib = useLibrary()
  const [q, setQ] = useState('')
  const [results, setResults] = useState(null)
  const [failed, setFailed] = useState(false)
  const [trending, setTrending] = useState([])
  const [zone, setZone] = useState('keys') // keys | results | recent
  const [kr, setKr] = useState(0)
  const [kc, setKc] = useState(0)
  const [rc, setRc] = useState(0)
  const card = useRef(null)
  const els = useRef([])

  useEffect(() => { getTrendingAll().then(setTrending).catch(() => {}) }, [])
  useEffect(() => {
    if (!q.trim()) { setFailed(false); return setResults(null) }
    setFailed(false)
    let live = true
    const t = setTimeout(() => searchMulti(q.trim()).then((r) => live && (setResults(r), setRc(0))).catch(() => live && (setFailed(true), setResults([]))), 300)
    return () => { live = false; clearTimeout(t) }
  }, [q])

  const empty = !q.trim()
  const list = empty ? trending : results || []
  const people = list.filter((x) => x.type === 'person')
  const titles = list.filter((x) => x.type !== 'person')
  const shownList = [...titles, ...people]

  const type = (ch) => { play('type'); setQ((s) => s + ch) }
  const pressKey = (k) => {
    if (k === 'space') return type(' ')
    if (k === 'delete') { play('type'); return setQ((s) => s.slice(0, -1)) }
    if (k === 'clear') { play('type'); return setQ('') }
    type(k)
  }

  const openResult = (it) => {
    if (!it) return
    addRecent(q)
    if (it.type === 'person') nav.push({ name: 'person', id: it.id, seed: it })
    else nav.open(it, els.current[shownList.indexOf(it)])
  }

  useRemote(active, (k) => {
    if (k === 'back') {
      if (zone === 'keys' && q) { play('type'); return setQ((s) => s.slice(0, -1)) }
      if (zone !== 'keys') return setZone('keys')
      return nav.pop()
    }
    if (zone === 'keys') {
      if (k === 'up') return setKr((r) => clamp(r - 1, 0, KEYS.length - 1))
      if (k === 'down') return kr === KEYS.length - 1 ? (shownList.length ? setZone('results') : undefined) : setKr(kr + 1)
      if (k === 'left') return setKc((c) => Math.max(0, Math.min(c, keyLen(kr) - 1) - 1))
      if (k === 'right') {
        const c = Math.min(kc, keyLen(kr) - 1)
        if (c >= keyLen(kr) - 1) return shownList.length ? setZone('results') : undefined
        return setKc(c + 1)
      }
      if (k === 'ok') return pressKey(KEYS[kr][Math.min(kc, keyLen(kr) - 1)])
      return
    }
    if (zone === 'recent') {
      if (k === 'up') return setZone('results')
      if (k === 'left') return rc === 0 ? setZone('keys') : setRc(rc - 1)
      if (k === 'right') return setRc((c) => clamp(c + 1, 0, lib.recent.length - 1))
      if (k === 'ok') { play('type'); setQ(lib.recent[rc]); return setZone('results') }
      return
    }
    // results
    if (k === 'left') return rc === 0 ? setZone('keys') : setRc(rc - 1)
    if (k === 'right') return setRc((c) => clamp(c + 1, 0, shownList.length - 1))
    if (k === 'down') return empty && lib.recent.length ? (setZone('recent'), setRc(0)) : undefined
    if (k === 'up') return
    if (k === 'ok') return openResult(shownList[rc])
  })

  // Physical keyboard typing.
  useEffect(() => {
    if (!active) return
    const on = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (e.key.length === 1 && /[a-z0-9 ]/i.test(e.key)) type(e.key.toLowerCase())
    }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [active])

  const bg = shownList.find((x) => x.backdrop)?.backdrop
  const focusItem = zone === 'results' ? shownList[rc] : null
  return (
    <div className="screen search">
      {bg && <Crossfade className="bg-blur" src={img(bg)} />}
      <div className="bg-shade" />
      <div className="s-left">
        <div className="kicker">Search</div>
        <div className={'s-query' + (q ? '' : ' empty')}>{q || 'Movies, series, people'}<span className="s-caret" /></div>
        <div className="s-keys">
          {KEYS.map((row, r) => (
            <div key={r} className={'s-krow' + (r === KEYS.length - 1 ? ' wide' : '')}>
              {row.map((k, c) => (
                <div key={k} className={'s-key' + (zone === 'keys' && r === kr && c === Math.min(kc, keyLen(kr) - 1) ? ' on' : '') + (k.length > 1 ? ' word' : '')}>{KEY_LABEL[k] || k}</div>
              ))}
            </div>
          ))}
        </div>
      </div>
      <div className="s-right">
        <div className="s-label">{empty ? 'Trending this week' : results === null ? '' : failed ? 'Search is unavailable right now' : shownList.length ? 'Results' : 'No results for “' + q + '”'}</div>
        <div className="s-grid">
          {shownList.map((it, i) => {
            const on = zone === 'results' && i === rc
            return (
              <div key={it.type + it.id} ref={(el) => (els.current[i] = el)} className="s-cell">
                {it.type === 'person' ? (
                  <div className={'s-person poster' + (on ? ' lit' : '')}><Img src={img(it.profile)} /></div>
                ) : (
                  <Poster it={it} near lit={on} focus={on} />
                )}
                <div className={'s-name' + (on ? ' on' : '')}>{it.title}</div>
                <div className="s-sub">{it.type === 'person' ? 'Person' : [it.year, it.type === 'tv' ? 'TV' : 'Movie'].filter(Boolean).join(' · ')}</div>
              </div>
            )
          })}
        </div>
        {empty && lib.recent.length > 0 && (
          <div className="s-recent">
            <div className="s-label">Recent searches</div>
            <div className="s-recent-list">
              {lib.recent.map((r, i) => <div key={r} className={'s-recent-item' + (zone === 'recent' && i === rc ? ' on' : '')}>{r}</div>)}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
