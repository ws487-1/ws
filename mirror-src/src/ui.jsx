// Small shared pieces. Each maps to one Composable later.
import React, { forwardRef, useEffect, useRef, useState } from 'react'
import { getLogo, img, peekLogo, preload, warm } from './api.js'

export const runtimeText = (min) => (min ? (min >= 60 ? Math.floor(min / 60) + 'h ' + (min % 60 ? (min % 60) + 'm' : '') : min + 'm').trim() : '')

// Image that crossfades when src changes. onReady(src) fires once the new image is on screen.
// instant = no fade (used when the image is already showing, e.g. after the expand transition).
export function Crossfade({ src, className = '', onReady, instant }) {
  const [layers, setLayers] = useState([])
  const latest = useRef(src)
  const n = useRef(0)
  const ready = useRef(onReady)
  ready.current = onReady
  useEffect(() => {
    latest.current = src
    if (!src) return setLayers([])
    const im = new Image()
    im.onload = () => {
      if (latest.current !== src) return
      setLayers((l) => (l.length && l[l.length - 1].src === src ? l : [...l.slice(-1), { src, id: ++n.current }]))
      ready.current && ready.current(src)
      setTimeout(() => setLayers((l) => l.slice(-1)), 1500)
    }
    im.src = src
  }, [src])
  return (
    <div className={'xfade ' + (instant ? 'instant ' : '') + className}>
      {layers.map((l) => (
        <img key={l.id} src={l.src} alt="" />
      ))}
    </div>
  )
}

// Fades in once loaded (remounts per src so state resets). className "fast" = 120ms.
export function FadeImg({ src, className = '', alt = '' }) {
  if (!src) return <div className={'ph ' + className} />
  return <FadeInner key={src} src={src} className={className} alt={alt} />
}
function FadeInner({ src, className, alt }) {
  const [ok, setOk] = useState(false)
  const ref = (el) => {
    if (el && el.complete && el.naturalWidth) setOk(true)
  }
  return <img ref={ref} src={src} alt={alt} className={'fade ' + className + (ok ? ' ok' : '')} onLoad={() => setOk(true)} />
}

// Title logo: shows ~40ms after "show" turns true (the backdrop is on screen), then a 120ms fade.
export function LateLogo({ src, show, className = '', alt = '' }) {
  const [on, setOn] = useState(false)
  useEffect(() => {
    setOn(false)
    if (!show || !src) return
    const t = setTimeout(() => setOn(true), 40)
    return () => clearTimeout(t)
  }, [show, src])
  return on ? <FadeImg className={'fast ' + className} src={src} alt={alt} /> : null
}

// The big artwork card (Menu + Browse). Forwards its element so the screen can measure it for the expand transition.
export const ArtCard = forwardRef(function ArtCard({ item }, ref) {
  const src = img(item.backdrop)
  const [ready, setReady] = useState(null)
  const [logo, setLogo] = useState(() => peekLogo(item) ?? null)
  useEffect(() => {
    const p = peekLogo(item)
    setLogo(p ?? null)
    if (p !== undefined) return
    let live = true
    getLogo(item.type, item.id).then((x) => live && setLogo(x)).catch(() => {})
    return () => {
      live = false
    }
  }, [item.type, item.id])
  return (
    <div className="home-art" ref={ref}>
      <Crossfade src={src} onReady={setReady} />
      <div className="art-shade" />
      <LateLogo className="art-logo" show={ready === src} src={img(logo)} alt={item.title} />
    </div>
  )
})

// Keep the neighbours of the focused item warm (backdrops + logos).
export function useWarm(items, col) {
  useEffect(() => {
    if (!items) return
    for (const d of [0, 1, -1, 2, -2, 3]) {
      const it = items[col + d]
      if (it) warm(it)
    }
  }, [items, col])
}

// Poster images only load near the focus (they are full-size originals), then stay loaded.
const seen = new Set()
export function Poster({ it, near, focus }) {
  const url = img(it.poster)
  if (near) seen.add(url)
  const src = near || seen.has(url) ? url : undefined
  return <div className={'poster focusable' + (focus ? ' focus' : '')}>{src && <img src={src} alt="" decoding="async" />}</div>
}

export function Clock() {
  const [now, setNow] = useState(new Date())
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 10000)
    return () => clearInterval(t)
  }, [])
  return (
    <div className="clock">
      <div className="time">{now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</div>
      <div className="date">{now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</div>
    </div>
  )
}

// Footer hint line.
export function Hints({ items }) {
  return (
    <div className="hints">
      {items.map((h, i) => (
        <span key={i}>{h}</span>
      ))}
    </div>
  )
}

export function Loading({ error, onRetry }) {
  return (
    <div className="center-note">
      {error ? (
        <>
          <div>Can't reach TMDB.</div>
          <div className="sub">{error}</div>
          <div className="btn on" onClick={onRetry}>Try again</div>
        </>
      ) : (
        <div className="pulse">Loading</div>
      )}
    </div>
  )
}
