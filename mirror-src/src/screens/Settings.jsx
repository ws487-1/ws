// Settings: minimal list. Up/Down = row, Left/Right = change value, OK = toggle / action.
import React, { useState } from 'react'
import { useRemote, clamp } from '../remote.js'
import { useSettings, setSetting } from '../settings.js'
import { SETS, play } from '../sound.js'
import { Crossfade } from '../ui.jsx'

const VOL_STEPS = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1]

export default function Settings({ active, nav, backdrop }) {
  const s = useSettings()
  const [i, setI] = useState(0)
  const setIds = Object.keys(SETS)
  const rows = [
    { id: 'sounds', label: 'Sounds', value: s.sounds ? 'On' : 'Off' },
    { id: 'volume', label: 'Volume', value: Math.round(s.volume * 100) + '%', bar: s.volume },
    { id: 'set', label: 'Sound set', value: SETS[s.soundSet] || 'Deep' },
    { id: 'audition', label: 'Try the sound sets', value: '' },
  ]
  const change = (dx) => {
    const r = rows[i].id
    if (r === 'sounds') setSetting('sounds', !s.sounds)
    if (r === 'volume') {
      const k = VOL_STEPS.indexOf(VOL_STEPS.reduce((a, b) => (Math.abs(b - s.volume) < Math.abs(a - s.volume) ? b : a)))
      const v = VOL_STEPS[clamp(k + dx, 0, VOL_STEPS.length - 1)]
      setSetting('volume', v)
      setTimeout(() => play('select', { force: true }), 0)
    }
    if (r === 'set') {
      const k = Math.max(0, setIds.indexOf(s.soundSet))
      setSetting('soundSet', setIds[(k + dx + setIds.length) % setIds.length])
      setTimeout(() => play('select', { force: true }), 0)
    }
  }
  useRemote(active, (k) => {
    if (k === 'back') return nav.pop()
    if (k === 'up') return setI((v) => clamp(v - 1, 0, rows.length - 1))
    if (k === 'down') return setI((v) => clamp(v + 1, 0, rows.length - 1))
    if (k === 'left' || k === 'right') return change(k === 'left' ? -1 : 1)
    if (k === 'ok') {
      if (rows[i].id === 'audition') return window.location.assign(import.meta.env.BASE_URL + 'sounds.html')
      if (rows[i].id !== 'volume') change(1)
    }
  })
  return (
    <div className="screen settings">
      <div className="set-head">
        <div className="kicker">Mirror</div>
        <h2>Settings</h2>
      </div>
      <div className="set-list">
        {rows.map((r, n) => (
          <div key={r.id} className={'set-row' + (n === i ? ' on' : '')}>
            <div className="set-label">{r.label}</div>
            <div className="set-value">
              {r.bar !== undefined && <span className="set-bar"><span style={{ width: r.bar * 100 + '%' }} /></span>}
              {r.value}
            </div>
          </div>
        ))}
      </div>
      <div className="set-credits">Sounds: Kenney Interface Sounds and Kenney UI Audio, CC0</div>
    </div>
  )
}
