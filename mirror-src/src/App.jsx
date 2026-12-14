// Navigation: a stack of screens. Only the top screen receives the remote.
// Stack entries: { name: 'home' | 'details' | 'sources' | 'player', ...params }
import React, { useEffect, useState } from 'react'
import Home from './screens/Home.jsx'
import Details from './screens/Details.jsx'
import SourcePicker from './screens/SourcePicker.jsx'
import PlayerOverlay from './screens/PlayerOverlay.jsx'

let uid = 0
const entry = (e) => ({ ...e, uid: ++uid })

function useScale() {
  const calc = () => Math.min(window.innerWidth / 1920, window.innerHeight / 1080)
  const [s, setS] = useState(calc)
  useEffect(() => {
    const on = () => setS(calc())
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [])
  return s
}

export default function App() {
  const [stack, setStack] = useState(() => [entry({ name: 'home' })])
  const scale = useScale()
  const nav = {
    push: (e) => setStack((s) => [...s, entry(e)]),
    pop: () => setStack((s) => (s.length > 1 ? s.slice(0, -1) : s)),
    replace: (e) => setStack((s) => [...s.slice(0, -1), entry(e)]),
  }
  const top = stack.length - 1
  const topName = stack[top].name

  return (
    <div className="stage">
      <div className="canvas" style={{ transform: 'translate(-50%, -50%) scale(' + scale + ')' }}>
        {stack.map((e, i) => {
          // A screen stays mounted (keeps its focus) but is only visible when it is on top,
          // or directly under the source picker, which is a overlay on Details.
          const visible = i === top || (topName === 'sources' && i === top - 1)
          const p = { active: i === top, visible, nav, ...e }
          return (
            <div key={e.uid} className={'layer' + (visible ? '' : ' hidden')}>
              {e.name === 'home' && <Home {...p} />}
              {e.name === 'details' && <Details {...p} />}
              {e.name === 'sources' && <SourcePicker {...p} />}
              {e.name === 'player' && <PlayerOverlay {...p} />}
            </div>
          )
        })}
      </div>
    </div>
  )
}
