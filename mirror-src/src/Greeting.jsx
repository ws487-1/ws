// Greeting on first load of a session: black screen, soft tone, "Good evening, Will." in light type,
// then a smooth fade into Home. Under ~2.5s, skippable with any key. Turned off in Settings.
import React, { useEffect, useState } from 'react'
import { getSettings } from './settings.js'
import { play } from './sound.js'

export const greetingText = (name, h = new Date().getHours()) =>
  (h < 5 ? 'Good evening' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening') + ', ' + (name || 'Will') + '.'

let shownThisSession = false
try { shownThisSession = sessionStorage.getItem('mirror.greeted') === '1' } catch {}

export default function Greeting() {
  const s = getSettings()
  const [state, setState] = useState(() => (shownThisSession || !s.greeting ? 'done' : 'in'))
  useEffect(() => {
    if (state === 'done') return
    shownThisSession = true
    try { sessionStorage.setItem('mirror.greeted', '1') } catch {}
    const t1 = setTimeout(() => play('greet'), 150)
    const t2 = setTimeout(() => setState((x) => (x === 'in' ? 'out' : x)), 1500)
    const t3 = setTimeout(() => setState('done'), 2300)
    const skip = () => setState((x) => (x === 'done' ? x : 'out'))
    window.addEventListener('keydown', skip)
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); window.removeEventListener('keydown', skip) }
  }, [])
  useEffect(() => {
    if (state !== 'out') return
    const t = setTimeout(() => setState('done'), 800)
    return () => clearTimeout(t)
  }, [state])
  if (state === 'done') return null
  return (
    <div className={'greeting ' + state}>
      <div className="greeting-text">{greetingText(s.name)}</div>
    </div>
  )
}
