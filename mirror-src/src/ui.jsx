// Small shared pieces. Each maps to one Composable later.
import React, { useEffect, useRef, useState } from 'react'

export const runtimeText = (min) => (min ? (min >= 60 ? Math.floor(min / 60) + 'h ' + (min % 60 ? (min % 60) + 'm' : '') : min + 'm').trim() : '')

// Image that crossfades when src changes (home / details backdrops).
export function Crossfade({ src, className = '' }) {
  const [layers, setLayers] = useState([])
  const latest = useRef(src)
  const n = useRef(0)
  useEffect(() => {
    latest.current = src
    if (!src) return setLayers([])
    const im = new Image()
    im.onload = () => {
      if (latest.current !== src) return
      setLayers((l) => (l.length && l[l.length - 1].src === src ? l : [...l.slice(-1), { src, id: ++n.current }]))
      setTimeout(() => setLayers((l) => l.slice(-1)), 900)
    }
    im.src = src
  }, [src])
  return (
    <div className={'xfade ' + className}>
      {layers.map((l) => (
        <img key={l.id} src={l.src} alt="" />
      ))}
    </div>
  )
}

// Fades in once loaded (remounts per src so state resets).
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

// Footer hint line, like Bald's bottom-right ("Menu · Weather forecast").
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
          <button className="btn on" onClick={onRetry}>Try again</button>
        </>
      ) : (
        <div className="pulse">Loading</div>
      )}
    </div>
  )
}
