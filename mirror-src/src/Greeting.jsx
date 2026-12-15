// Greeting (round 6, mockup B): "Good evening, Will." over the blurred backdrop of the first Home title, no date.
// Plays on every page load / refresh (like the Android TV app launching). Any key skips it.
// Phases: 'in' (held) -> 'out' (text fades, then the blurred layer fades to reveal the identical Home backdrop)
// -> 'done'. Home's elements fade in once the text is gone; the backdrop rotation only starts at 'done'.
import React, { useEffect, useState } from 'react'
import { getSettings } from './settings.js'
import { play } from './sound.js'
import { getBrowse, peekBrowse, img } from './api.js'
import { Crossfade } from './ui.jsx'

export const greetingText = (name, h = new Date().getHours()) =>
  (h < 5 ? 'Good evening' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening') + ', ' + (name || 'Will') + '.'

export const greetingEnabled = () => !!getSettings().greeting

export default function Greeting({ onReveal, onDone }) {
  const s = getSettings()
  const [state, setState] = useState(() => (s.greeting ? 'in' : 'done'))
  const first = peekBrowse('movie')?.[0]?.items?.[0]
  const [bg, setBg] = useState(first ? first.backdrop : null)
  const [ready, setReady] = useState(false)

  // The first Home backdrop is the first item of the Movies preview, exactly what Home shows first.
  useEffect(() => {
    if (state === 'done' || bg) return
    let live = true
    getBrowse('movie').then((d) => live && setBg(d[0]?.items?.[0]?.backdrop || null)).catch(() => live && setReady(true))
    return () => { live = false }
  }, [])
  useEffect(() => {
    if (!bg) return
    let live = true
    const im = new Image()
    im.src = img(bg)
    im.decode().catch(() => {}).then(() => live && setReady(true))
    const t = setTimeout(() => live && setReady(true), 1500)
    return () => { live = false; clearTimeout(t) }
  }, [bg])

  useEffect(() => {
    if (state !== 'in' || !ready) return
    const t1 = setTimeout(() => play('greet'), 150)
    const t2 = setTimeout(() => setState('out'), 1900)
    const skip = () => setState((x) => (x === 'in' ? 'out' : x))
    window.addEventListener('keydown', skip)
    return () => { clearTimeout(t1); clearTimeout(t2); window.removeEventListener('keydown', skip) }
  }, [state, ready])
  useEffect(() => {
    if (state !== 'out') return
    const t1 = setTimeout(() => onReveal && onReveal(), 350)
    const t2 = setTimeout(() => { setState('done'); onDone && onDone() }, 1000)
    return () => { clearTimeout(t1); clearTimeout(t2) }
  }, [state])
  useEffect(() => {
    if (!s.greeting) { onReveal && onReveal(); onDone && onDone() }
  }, [])
  if (state === 'done') return null
  return (
    <div className={'greeting ' + state + (ready ? ' ready' : '')}>
      {bg && <Crossfade className="bg-blur greet-bg" src={img(bg)} />}
      <div className="greet-dim" />
      <div className="greeting-text">{greetingText(s.name)}</div>
    </div>
  )
}
