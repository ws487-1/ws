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
// Close = the open timeline played backwards. Open: content fades out quickly, image expands over FLY_MS while the
// shades cross-blend from SHADE_DELAY, Details content rises in once it lands. Close: Details content falls out over
// OUT_MS, then the image shrinks over FLY_MS after CLOSE_DELAY while the shades blend back, then Home's logo fades in.
const CLOSE_DELAY = 250
const OUT_MS = 240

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

// Logo box measured on the card, expressed relative to the card rect, then scaled with the fly as it grows/shrinks.
function logoStyle(l, from) {
  return { left: (l.x - from.x) / from.w * 100 + '%', top: (l.y - from.y) / from.h * 100 + '%', width: l.w / from.w * 100 + '%', height: l.h / from.h * 100 + '%' }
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
    const t = setTimeout(() => end.current(), fly.dir === 'open' ? SHADE_DELAY + SHADE_MS + 30 : CLOSE_DELAY + FLY_MS + 20)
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
      {fly.logo && <img className="fly-logo" src={fly.logo.src} alt="" style={logoStyle(fly.logo, fly.from)} />}
      {!fly.logo && fly.logoText && <div className="fly-logo art-title-fallback" style={logoStyle(fly.logoText, fly.from)}>{fly.logoText.text}</div>}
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

  const [logoIn, setLogoIn] = useState(false)
  const cardLogo = (el) => {
    if (!el) return {}
    const lg = el.querySelector('.art-logo')
    if (lg && lg.complete !== false) { const r = rectOf(lg); return { logo: { src: lg.src, ...r } } }
    const tx = el.querySelector('.art-title-fallback')
    if (tx) { const r = rectOf(tx); return { logoText: { text: tx.textContent, ...r } } }
    return {}
  }

  const nav = {
    push: (e) => setStack((s) => {
      const top = s[s.length - 1]
      // ignore a repeated push of the same screen (double key press)
      if (top.name === e.name && top.id === e.id && (e.name === 'person' || e.name === 'sources' || e.name === 'search' || e.name === 'settings')) return s
      if (flyRef.current) return s
      return [...s, entry(e)]
    }),
    // Replace (Sources -> Player, Player -> Sources): the old screen stays on top and fades out over the new one,
    // which fades in underneath, so the swap crossfades instead of cutting.
    replace: (e) => {
      const s0 = stackRef.current
      const old = s0[s0.length - 1]
      setStack((s) => [...s.slice(0, -1), entry(e), { ...old, leaving: true }])
      setTimeout(() => setStack((st) => st.filter((x) => x.uid !== old.uid)), 300)
    },
    // Open Details for a poster/card item; el is the element whose backdrop should expand.
    open: (item, el) => {
      const top = stackRef.current[stackRef.current.length - 1]
      if (flyRef.current || (top.name === 'details' && top.phase !== 'open')) return
      const rect = el ? rectOf(el) : FULL
      const src = img(item.backdrop || item.poster)
      if (!src) return setStack((s) => [...s, entry({ name: 'details', type: item.type, id: item.id, seed: item, phase: 'open', hero: { src: null, rect } })])
      const lg = cardLogo(el)
      const e = entry({ name: 'details', type: item.type, id: item.id, seed: item, phase: 'opening', hero: { src, rect, card: !!lg.logo || !!lg.logoText, ...lg } })
      setStack((s) => [...s, e])
      setFly({ uid: e.uid, dir: 'open', src, from: rect, to: FULL, z: 1000, ...lg })
    },
    pop: () => {
      const s = stackRef.current
      const top = s[s.length - 1]
      if (top.name === 'details') {
        if (top.phase !== 'open') return
        setStack((st) => st.map((e) => (e.uid === top.uid ? { ...e, phase: 'closing' } : e)))
        if (!top.hero?.src) return setStack((st) => st.filter((e) => e.uid !== top.uid))
        // Refresh the landing rect and logo from the card underneath, in case Home's featured item moved on.
        const under = canvas.current.querySelectorAll('.layer')[s.length - 2]
        const card = under && under.querySelector('.home-art')
        let to = top.hero.rect
        let lg = { logo: top.hero.logo, logoText: top.hero.logoText }
        if (card && top.hero.card) { to = rectOf(card); lg = cardLogo(card) }
        // The close fly sits above the closing Details (as the open fly sits above everything), so the shades are
        // exactly the open shades reversed and nothing underneath can flash through.
        setFly({ uid: top.uid, dir: 'close', src: top.hero.src, from: FULL, to, z: 1000, ...lg })
      } else {
        if (s.length < 2 || top.leaving) return
        setStack((st) => st.map((e) => (e.uid === top.uid ? { ...e, leaving: true } : e)))
        setTimeout(() => setStack((st) => st.filter((e) => e.uid !== top.uid)), 300)
      }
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
      if (f.logo || f.logoText) {
        setLogoIn(true)
        setTimeout(() => setLogoIn(false), 420)
      }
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
          // The screen directly underneath is always kept painted, so a screen fading in (screenIn) or a leaving screen
          // fading out blends with it instead of dipping through black.
          const visible = i === top || i === top - 1
          // A leaving screen on top (Back, or a replace) hands input to the screen below once it starts leaving.
          const topLive = topE.leaving && top > 0 ? top - 1 : top
          const p = { active: i === topLive && !e.leaving && e.phase !== 'opening' && e.phase !== 'closing', visible, nav, ...e }
          // While Details opens or closes from a card, that card's own logo is hidden; the fly carries it and fades it.
          const hideLogo = fly && fly.dir === 'open' && (fly.logo || fly.logoText) && i === top - 1 && topE.phase === 'opening'
          const hideLogoClose = fly && fly.dir === 'close' && (fly.logo || fly.logoText) && i === top - 1
          return (
            <div key={e.uid} className={'layer' + (visible ? '' : ' hidden') + (e.leaving ? ' leaving' : '') + (topE.leaving && i === top - 1 ? ' under-leaving' : '') + (hideLogo || hideLogoClose ? ' logo-held' : '') + (logoIn && i === top ? ' logo-in' : '')} style={{ zIndex: 10 + i * 10 }}>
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
