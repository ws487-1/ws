// Navigation: a stack of screens. Only the top screen receives the remote.
// Stack entries: { name: 'menu' | 'browse' | 'placeholder' | 'details' | 'sources' | 'player', ...params }
//
// Shared-element transition: opening Details expands the artwork card into the full-screen backdrop,
// Back (Backspace) shrinks it again. The moving image is <Fly>, one <img> with the same (already loaded) URL,
// animated between two rectangles in canvas coordinates. Details waits (phase 'opening'/'closing')
// until it ends.
import React, { useEffect, useRef, useState } from 'react'
import MenuHome from './screens/MenuHome.jsx'
import Browse from './screens/Browse.jsx'
import Placeholder from './screens/Placeholder.jsx'
import Settings from './screens/Settings.jsx'
import { installKeySounds } from './sound.js'
import Search from './screens/Search.jsx'
import Person from './screens/Person.jsx'
import Greeting from './Greeting.jsx'
import Details from './screens/Details.jsx'
import SourcePicker from './screens/SourcePicker.jsx'
import PlayerOverlay from './screens/PlayerOverlay.jsx'
import { img } from './api.js'

const FULL = { x: 0, y: 0, w: 1920, h: 1080 }
const FLY_MS = 460
const SHADE_MS = 420 // Details' gradient fades in over the last part of the expand
const SHADE_DELAY = 180
const CLOSE_DELAY = 160 // on Back the gradient fades out first, then the image shrinks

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

// F toggles fullscreen. Esc is left to the browser (it leaves fullscreen) and does nothing in the app;
// Back is Backspace everywhere (remote.js).
function useFullscreenKey() {
  useEffect(() => {
    const on = (e) => {
      if ((e.key !== 'f' && e.key !== 'F') || e.ctrlKey || e.metaKey || e.altKey) return
      e.preventDefault()
      if (document.fullscreenElement) document.exitFullscreen?.()
      else document.documentElement.requestFullscreen?.().catch(() => {})
    }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [])
}

function Fly({ fly, onEnd }) {
  const [go, setGo] = useState(false)
  const end = useRef(onEnd)
  end.current = onEnd
  useEffect(() => {
    const a = requestAnimationFrame(() => requestAnimationFrame(() => setGo(true)))
    return () => cancelAnimationFrame(a)
  }, [])
  useEffect(() => {
    if (!go) return
    const t = setTimeout(() => end.current(), fly.dir === 'open' ? SHADE_DELAY + SHADE_MS + 30 : CLOSE_DELAY + FLY_MS + 160)
    return () => clearTimeout(t)
  }, [go])
  const delay = fly.dir === 'close' ? CLOSE_DELAY : 0
  const r = go ? fly.to : fly.from
  const ease = FLY_MS + 'ms cubic-bezier(.4,0,.2,1) ' + delay + 'ms'
  const style = {
    left: r.x, top: r.y, width: r.w, height: r.h,
    borderRadius: r === FULL ? 0 : 4,
    transition: go ? ['left', 'top', 'width', 'height'].map((p) => p + ' ' + ease).join(', ') + ', border-radius ' + FLY_MS + 'ms ease ' + delay + 'ms' : 'none',
    zIndex: fly.z,
  }
  return (
    <div className={'fly ' + fly.dir} style={style}>
      <img src={fly.src} alt="" />
      {/* open: the card's own light shade starts on, and cross-blends into the Details shade.
          close: the reverse, so the shade never lifts between Details and the card. */}
      <div className={'fly-art' + (go ? ' go' : '')} />
      <div className={'fly-shade' + (go ? ' go' : '')} />
    </div>
  )
}

export default function App() {
  const [stack, setStack] = useState(() => [entry({ name: 'menu' })])
  const [fly, setFly] = useState(null)
  const scale = useScale()
  const canvas = useRef(null)
  const stackRef = useRef(stack)
  stackRef.current = stack
  const flyRef = useRef(fly)
  flyRef.current = fly
  useFullscreenKey()
  useEffect(installKeySounds, [])

  // Element -> canvas coordinates (independent of the window scale).
  const rectOf = (el) => {
    const c = canvas.current.getBoundingClientRect()
    const r = el.getBoundingClientRect()
    const s = c.width / 1920
    return { x: (r.left - c.left) / s, y: (r.top - c.top) / s, w: r.width / s, h: r.height / s }
  }

  const nav = {
    push: (e) => setStack((s) => {
      const top = s[s.length - 1]
      // ignore a repeated push of the same screen (double key press)
      if (top.name === e.name && top.id === e.id && (e.name === 'person' || e.name === 'sources' || e.name === 'search' || e.name === 'settings')) return s
      if (flyRef.current) return s
      return [...s, entry(e)]
    }),
    replace: (e) => setStack((s) => [...s.slice(0, -1), entry(e)]),
    // Open Details for a poster/card item; el is the element whose backdrop should expand.
    open: (item, el) => {
      const top = stackRef.current[stackRef.current.length - 1]
      if (flyRef.current || (top.name === 'details' && top.phase !== 'open')) return
      const rect = el ? rectOf(el) : FULL
      const src = img(item.backdrop || item.poster)
      if (!src) return setStack((s) => [...s, entry({ name: 'details', type: item.type, id: item.id, seed: item, phase: 'open', hero: { src: null, rect } })])
      const e = entry({ name: 'details', type: item.type, id: item.id, seed: item, phase: 'opening', hero: { src, rect } })
      setStack((s) => [...s, e])
      setFly({ uid: e.uid, dir: 'open', src, from: rect, to: FULL, z: 1000 })
    },
    pop: () => {
      const s = stackRef.current
      const top = s[s.length - 1]
      if (top.name === 'details') {
        if (top.phase !== 'open') return
        setStack((st) => st.map((e) => (e.uid === top.uid ? { ...e, phase: 'closing' } : e)))
        if (!top.hero?.src) return setStack((st) => st.filter((e) => e.uid !== top.uid))
        setFly({ uid: top.uid, dir: 'close', src: top.hero.src, from: FULL, to: top.hero.rect, z: 10 + (s.length - 1) * 10 - 5 })
      } else setStack((st) => (st.length > 1 ? st.slice(0, -1) : st))
    },
  }

  const flyEnd = () => {
    const f = flyRef.current
    if (!f) return
    if (f.dir === 'open') {
      setStack((st) => st.map((e) => (e.uid === f.uid ? { ...e, phase: 'open' } : e)))
      // keep the moving image one more frame so Details' own backdrop is painted underneath
      requestAnimationFrame(() => requestAnimationFrame(() => setFly((x) => (x && x.uid === f.uid ? null : x))))
    } else {
      setStack((st) => st.filter((e) => e.uid !== f.uid))
      setFly(null)
    }
  }

  const top = stack.length - 1
  const topE = stack[top]
  const transient = topE.name === 'details' && topE.phase !== 'open'

  return (
    <div className="stage">
      <div className="canvas" ref={canvas} style={{ transform: 'translate(-50%, -50%) scale(' + scale + ')' }}>
        {stack.map((e, i) => {
          // A screen stays mounted (keeps its focus) but is only visible when it is on top, or directly under an
          // overlay (source picker) or a Details that is still opening / closing.
          const visible = i === top || (i === top - 1 && (topE.name === 'sources' || transient))
          const p = { active: i === top && e.phase !== 'opening' && e.phase !== 'closing', visible, nav, ...e }
          return (
            <div key={e.uid} className={'layer' + (visible ? '' : ' hidden')} style={{ zIndex: 10 + i * 10 }}>
              {e.name === 'menu' && <MenuHome {...p} />}
              {e.name === 'browse' && <Browse {...p} />}
              {e.name === 'placeholder' && <Placeholder {...p} />}
              {e.name === 'settings' && <Settings {...p} />}
              {e.name === 'search' && <Search {...p} />}
              {e.name === 'person' && <Person {...p} />}
              {e.name === 'details' && <Details {...p} />}
              {e.name === 'sources' && <SourcePicker {...p} />}
              {e.name === 'player' && <PlayerOverlay {...p} />}
            </div>
          )
        })}
        <Greeting />
        {fly && <Fly key={fly.uid + fly.dir} fly={fly} onEnd={flyEnd} />}
      </div>
    </div>
  )
}
