// Player overlay: a fake paused frame (the backdrop) with transport controls. Nothing plays.
// Up/Down switches between the progress bar and the buttons. Left/Right seeks (bar) or moves (buttons).
// The overlay hides after a few seconds while "playing"; any key brings it back.
import React, { useEffect, useRef, useState } from 'react'
import { Play, Pause, RotateCcw, RotateCw, ListVideo } from 'lucide-react'
import { img } from '../api.js'
import { useRemote, clamp } from '../remote.js'
import { Crossfade } from '../ui.jsx'

const clock = (s) => {
  s = Math.max(0, Math.round(s))
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60
  return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0')
}

export default function PlayerOverlay({ active, nav, backdrop, title, sub, runtime }) {
  const total = (runtime || 110) * 60
  const [pos, setPos] = useState(Math.round(total * 0.32))
  const [playing, setPlaying] = useState(false)
  const [shown, setShown] = useState(true)
  const [focus, setFocus] = useState(1) // 'bar' = -1, buttons 0..3
  const idle = useRef(0)
  const [bump, setBump] = useState(0)

  useEffect(() => {
    if (!playing) return
    const t = setInterval(() => setPos((p) => Math.min(total, p + 1)), 1000)
    return () => clearInterval(t)
  }, [playing, total])

  // Auto-hide 4s after the last key while playing.
  useEffect(() => {
    clearTimeout(idle.current)
    if (shown && playing) idle.current = setTimeout(() => setShown(false), 4000)
    return () => clearTimeout(idle.current)
  }, [shown, playing, bump])

  const seek = (d) => setPos((p) => clamp(p + d, 0, total))
  useRemote(active, (k) => {
    if (k === 'back') return nav.pop()
    setBump((b) => b + 1)
    if (!shown) return setShown(true)
    setShown(true)
    if (k === 'up') setFocus(-1)
    if (k === 'down') setFocus((f) => (f === -1 ? 1 : f))
    if (k === 'left') focus === -1 ? seek(-10) : setFocus((f) => clamp(f - 1, 0, 3))
    if (k === 'right') focus === -1 ? seek(10) : setFocus((f) => clamp(f + 1, 0, 3))
    if (k === 'ok') {
      if (focus === 0) seek(-10)
      if (focus === 1 || focus === -1) setPlaying((p) => !p)
      if (focus === 2) seek(10)
      if (focus === 3) nav.replace({ name: 'sources', backdrop, title, sub, runtime })
    }
  })

  const btn = (i, icon, label) => (
    <div className={'pbtn' + (focus === i ? ' on' : '')} aria-label={label}>{icon}</div>
  )
  return (
    <div className={'screen player' + (shown ? '' : ' idle')}>
      <Crossfade className="bg-frame" src={img('original', backdrop)} />
      <div className="vignette" />
      <div className="osd">
        <div className="osd-title">{title}</div>
        {sub && <div className="osd-sub">{sub}</div>}
        <div className={'bar' + (focus === -1 ? ' on' : '')}>
          <div className="bar-fill" style={{ width: (pos / total) * 100 + '%' }} />
          <div className="bar-knob" style={{ left: (pos / total) * 100 + '%' }} />
        </div>
        <div className="times"><span>{clock(pos)}</span><span>{clock(total - pos)} left</span></div>
        <div className="controls">
          {btn(0, <RotateCcw size={30} strokeWidth={1.5} />, 'Back 10 seconds')}
          {btn(1, playing ? <Pause size={34} strokeWidth={1.5} /> : <Play size={34} strokeWidth={1.5} />, 'Play / pause')}
          {btn(2, <RotateCw size={30} strokeWidth={1.5} />, 'Forward 10 seconds')}
          {btn(3, <ListVideo size={30} strokeWidth={1.5} />, 'Sources')}
        </div>
      </div>
      {!playing && <div className="paused-mark">Paused</div>}
    </div>
  )
}
