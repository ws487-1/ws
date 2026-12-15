// Settings: minimal list. Up/Down = row, Left/Right = change value, OK = toggle / action.
// Name: OK opens a small on-screen keyboard; physical typing also works.
import React, { useEffect, useState } from 'react'
import { useRemote, clamp } from '../remote.js'
import { useSettings, setSetting } from '../settings.js'
import { SETS, play } from '../sound.js'
import { clearSaved, clearRecent } from '../library.js'

const VOL_STEPS = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1]
const LETTERS = 'abcdefghijklmnopqrstuvwxyz'.split('')
const NAME_KEYS = [...LETTERS, 'space', 'delete', 'done']
const KEY_LABEL = { space: 'Space', delete: 'Delete', done: 'Done' }
const COLS = 9

export default function Settings({ active, nav }) {
  const s = useSettings()
  const [i, setI] = useState(0)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState('')
  const [nk, setNk] = useState(0)
  const [cleared, setCleared] = useState('')
  const setIds = Object.keys(SETS)
  const rows = [
    { id: 'sounds', label: 'Sounds', value: s.sounds ? 'On' : 'Off' },
    { id: 'volume', label: 'Volume', value: Math.round(s.volume * 100) + '%', bar: s.volume },
    { id: 'set', label: 'Sound set', value: SETS[s.soundSet] || 'Deep' },
    { id: 'audition', label: 'Try the sound sets', value: '' },
    { id: 'greeting', label: 'Greeting', value: s.greeting ? 'On' : 'Off' },
    { id: 'outline', label: 'Outline highlight on posters and cast', value: s.outline ? 'On' : 'Off' },
    { id: 'name', label: 'Your name', value: s.name },
    { id: 'clear', label: 'Clear saved titles and recent searches', value: cleared },
    { id: 'credits', label: 'Credits', value: '' },
  ]
  const change = (dx) => {
    const r = rows[i].id
    if (r === 'sounds') setSetting('sounds', !s.sounds)
    if (r === 'greeting') setSetting('greeting', !s.greeting)
    if (r === 'outline') setSetting('outline', !s.outline)
    if (r === 'volume') {
      const k = VOL_STEPS.indexOf(VOL_STEPS.reduce((a, b) => (Math.abs(b - s.volume) < Math.abs(a - s.volume) ? b : a)))
      setSetting('volume', VOL_STEPS[clamp(k + dx, 0, VOL_STEPS.length - 1)])
      setTimeout(() => play('select', { force: true }), 0)
    }
    if (r === 'set') {
      const k = Math.max(0, setIds.indexOf(s.soundSet))
      setSetting('soundSet', setIds[(k + dx + setIds.length) % setIds.length])
      setTimeout(() => play('select', { force: true }), 0)
    }
  }
  const finishName = () => {
    setSetting('name', draft.trim() || 'Will')
    setEditing(false)
  }
  const nameKey = (k) => {
    play('type')
    if (k === 'space') return setDraft((d) => (d.length < 20 ? d + ' ' : d))
    if (k === 'delete') return setDraft((d) => d.slice(0, -1))
    if (k === 'done') return finishName()
    setDraft((d) => (d.length < 20 ? d + k : d))
  }
  useRemote(active, (k) => {
    if (editing) {
      if (k === 'back') return draft ? setDraft((d) => d.slice(0, -1)) : setEditing(false)
      if (k === 'left') return setNk((n) => Math.max(0, n - 1))
      if (k === 'right') return setNk((n) => Math.min(NAME_KEYS.length - 1, n + 1))
      if (k === 'up') return setNk((n) => Math.max(0, n - COLS))
      if (k === 'down') return setNk((n) => Math.min(NAME_KEYS.length - 1, n + COLS))
      if (k === 'ok') return nameKey(NAME_KEYS[nk])
      return
    }
    if (k === 'back') return nav.pop()
    if (k === 'up') return setI((v) => clamp(v - 1, 0, rows.length - 1))
    if (k === 'down') return setI((v) => clamp(v + 1, 0, rows.length - 1))
    if (k === 'left' || k === 'right') return change(k === 'left' ? -1 : 1)
    if (k === 'ok') {
      const r = rows[i].id
      if (r === 'audition') return window.location.assign(import.meta.env.BASE_URL + 'sounds.html')
      if (r === 'name') { setDraft(s.name); setNk(0); return setEditing(true) }
      if (r === 'clear') { clearSaved(); clearRecent(); setCleared('Cleared'); setTimeout(() => setCleared(''), 2000); return }
      if (r !== 'volume' && r !== 'credits') change(1)
    }
  })
  useEffect(() => {
    if (!editing) return
    const on = (e) => {
      if (e.key.length === 1 && /[a-z ]/i.test(e.key)) { play('type'); setDraft((d) => (d.length < 20 ? d + e.key : d)) }
    }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [editing])

  return (
    <div className="screen settings">
      <div className="set-head">
        <div className="kicker">Mirror</div>
        <h2>Settings</h2>
      </div>
      <div className="set-list">
        {rows.map((r, n) => (
          <div key={r.id} className={'set-row' + (n === i ? ' on' : '') + (r.id === 'credits' ? ' credits' : '')}>
            {r.id === 'credits' ? (
              <div className="set-credits-inline">Data and images from TMDB. This product uses the TMDB API but is not endorsed or certified by TMDB. Sounds: Kenney Interface Sounds and Kenney UI Audio (CC0). Font: DM Sans (OFL).</div>
            ) : (
              <>
                <div className="set-label">{r.label}</div>
                <div className="set-value">
                  {r.bar !== undefined && <span className="set-bar"><span style={{ width: r.bar * 100 + '%' }} /></span>}
                  {r.value}
                </div>
              </>
            )}
          </div>
        ))}
      </div>
      {editing && (
        <div className="name-edit">
          <div className="name-box">
            <div className="kicker">Your name</div>
            <div className="s-query">{draft}<span className="s-caret" /></div>
            <div className="name-keys">
              {NAME_KEYS.map((k, n) => <div key={k} className={'s-key' + (n === nk ? ' on' : '') + (k.length > 1 ? ' word' : '')}>{KEY_LABEL[k] || k}</div>)}
            </div>
          </div>
        </div>
      )}
      <div className="set-credits">Sounds: Kenney Interface Sounds and Kenney UI Audio, CC0</div>
    </div>
  )
}
