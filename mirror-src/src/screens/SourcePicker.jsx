// Source picker: placeholder list only. There are no real providers or links anywhere in this app.
import React, { useState } from 'react'
import { img } from '../api.js'
import { useRemote, clamp } from '../remote.js'
import { Crossfade, Hints } from '../ui.jsx'

const SOURCES = [
  { q: '2160p', v: 'HDR10', size: '24.1 GB', a: 'English · 5.1' },
  { q: '2160p', v: 'Dolby Vision', size: '18.7 GB', a: 'English · Atmos' },
  { q: '1080p', v: 'HDR10', size: '9.4 GB', a: 'English · 5.1' },
  { q: '1080p', v: 'SDR', size: '4.2 GB', a: 'English · 5.1' },
  { q: '720p', v: 'SDR', size: '1.8 GB', a: 'English · Stereo' },
  { q: '480p', v: 'SDR', size: '0.9 GB', a: 'English · Stereo' },
]

export default function SourcePicker({ active, nav, backdrop, title, sub, runtime }) {
  const [i, setI] = useState(0)
  useRemote(active, (k) => {
    if (k === 'back') nav.pop()
    if (k === 'up') setI((v) => clamp(v - 1, 0, SOURCES.length - 1))
    if (k === 'down') setI((v) => clamp(v + 1, 0, SOURCES.length - 1))
    if (k === 'ok') nav.replace({ name: 'player', backdrop, title, sub: sub || 'Source ' + (i + 1) + ' · ' + SOURCES[i].q, runtime, source: i + 1 })
  })
  return (
    <div className="screen sources">
      <Crossfade className="bg-blur" src={img('w1280', backdrop)} />
      <div className="bg-shade heavy" />
      <div className="src-head">
        <div className="kicker">Sources</div>
        <h2>{title}</h2>
        {sub && <div className="meta">{sub}</div>}
        <p className="note">Placeholder list. This mockup has no real providers or playback.</p>
      </div>
      <div className="src-list">
        {SOURCES.map((s, n) => (
          <div key={n} className={'src-row' + (n === i ? ' on' : '')}>
            <div className="src-name">Source {n + 1}</div>
            <div className="src-spec">{s.q} · {s.v} · {s.size}</div>
            <div className="src-aud">{s.a}</div>
          </div>
        ))}
      </div>
      <Hints items={['↑↓ Choose', 'OK Play', 'Esc Back']} />
    </div>
  )
}
