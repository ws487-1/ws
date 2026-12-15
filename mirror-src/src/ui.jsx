// Small shared pieces. Each maps to one Composable later.
import React, { forwardRef, useEffect, useRef, useState } from 'react'
import { getLogo, img, peekLogo, preload, warm } from './api.js'

// <img> that hides itself if the file fails, so a missing image shows the plain dark placeholder instead of a broken-image icon.
export function Img({ src, className = '', ...rest }) {
  const [bad, setBad] = useState(false)
  useEffect(() => setBad(false), [src])
  if (!src || bad) return null
  return <img src={src} alt="" className={className} onError={() => setBad(true)} {...rest} />
}

export const runtimeText = (min) => (min ? (min >= 60 ? Math.floor(min / 60) + 'h ' + (min % 60 ? (min % 60) + 'm' : '') : min + 'm').trim() : '')

// Image that crossfades when src changes.
// Layers are a stack: a new image is decoded first (decode()), then laid on top and faded in from 0 to 1.
// Everything underneath keeps its current opacity, so an interrupted fade never snaps. Layers below the top one
// are only dropped once the top layer has fully faded in (and only if it is still the newest image).
// The first image is shown straight away (no fade), so a freshly mounted screen never starts from black.
// onReady(src) fires once the new image is on screen. instant = no fade at all.
const FADE_MS = 420
export function Crossfade({ src, className = '', onReady, instant }) {
  const [layers, setLayers] = useState(() => (src ? [{ src, id: 0, on: true, instant: true }] : []))
  const latest = useRef(src)
  const shown = useRef(src)
  const n = useRef(0)
  const layers0 = useRef(true)
  const ready = useRef(onReady)
  ready.current = onReady
  useEffect(() => {
    latest.current = src
    if (!src) return setLayers([])
    if (shown.current === src) {
      // first image: it is shown straight away, so report it ready once it has loaded (the logo waits for this)
      const first = layers0.current
      if (first) {
        layers0.current = false
        const im0 = new Image()
        im0.src = src
        const ok = () => ready.current && ready.current(src)
        if (im0.decode) im0.decode().then(ok, ok)
        else ok()
      }
      return
    }
    let live = true
    const im = new Image()
    im.src = src
    const go = () => {
      if (!live || latest.current !== src) return
      shown.current = src
      const id = ++n.current
      setLayers((l) => [...(l.length > 4 ? l.slice(-4) : l), { src, id, on: !!instant, instant: !!instant }])
      if (!instant) {
        requestAnimationFrame(() => requestAnimationFrame(() => setLayers((l) => l.map((x) => (x.id === id ? { ...x, on: true } : x)))))
        // fallback in case transitionend does not fire
        setTimeout(() => setLayers((l) => (l.length > 1 && l[l.length - 1].id === id ? l.slice(-1) : l)), FADE_MS + 250)
      } else setLayers((l) => l.slice(-1))
      ready.current && ready.current(src)
    }
    if (im.decode) im.decode().then(go, () => { if (im.complete) go(); else { im.onload = go; im.onerror = go } })
    else { im.onload = go; if (im.complete) go() }
    return () => { live = false }
  }, [src])
  const done = (id) => setLayers((l) => (l.length > 1 && l[l.length - 1].id === id ? l.slice(-1) : l))
  return (
    <div className={'xfade ' + (instant ? 'instant ' : '') + className}>
      {layers.map((l) => (
        <img key={l.id} src={l.src} alt="" className={(l.on ? 'on' : '') + (l.instant ? ' instant' : '')} onTransitionEnd={(e) => e.propertyName === 'opacity' && done(l.id)} onError={(e) => { e.currentTarget.style.visibility = 'hidden' }} />
      ))}
    </div>
  )
}

// Fades in once loaded (remounts per src so state resets). className "fast" = 120ms.
export function FadeImg({ src, className = '', alt = '', instant, onError }) {
  if (!src) return <div className={'ph ' + className} />
  return <FadeInner key={src} src={src} className={className} alt={alt} instant={instant} onError={onError} />
}
function FadeInner({ src, className, alt, instant, onError }) {
  const [ok, setOk] = useState(!!instant)
  const ref = (el) => {
    if (el && el.complete && el.naturalWidth) setOk(true)
  }
  return <img ref={ref} src={src} alt={alt} className={'fade ' + className + (ok ? ' ok' : '')} onLoad={() => setOk(true)} onError={onError} />
}

// Title logo: shows ~40ms after "show" turns true (the backdrop is on screen), then a 120ms fade.
export function LateLogo({ src, show, className = '', alt = '', instant, onError }) {
  const [on, setOn] = useState(() => !!(instant && show && src))
  useEffect(() => {
    setOn(false)
    if (!show || !src) return
    const t = setTimeout(() => setOn(true), 40)
    return () => clearTimeout(t)
  }, [show, src])
  return on ? <FadeImg instant={instant} className={'fast ' + className} src={src} alt={alt} onError={onError} /> : null
}

// The big artwork card (Menu + Browse). Forwards its element so the screen can measure it for the expand transition.
export const ArtCard = forwardRef(function ArtCard({ item }, ref) {
  const src = img(item.backdrop)
  const [ready, setReady] = useState(null)
  const [logo, setLogo] = useState(() => peekLogo(item) ?? null)
  const [logoDone, setLogoDone] = useState(() => peekLogo(item) !== undefined)
  const [logoBad, setLogoBad] = useState(false)
  useEffect(() => setLogoBad(false), [item.type, item.id])
  const cachedAtMount = useRef(peekLogo(item) !== undefined)
  useEffect(() => {
    const q = peekLogo(item)
    setLogo(q ?? null)
    setLogoDone(q !== undefined)
    if (q !== undefined) return
    let live = true
    getLogo(item.type, item.id).then((x) => { if (live) { setLogo(x); setLogoDone(true) } }).catch(() => live && setLogoDone(true))
    return () => {
      live = false
    }
  }, [item.type, item.id])
  return (
    <div className="home-art" ref={ref}>
      <Crossfade src={src} onReady={setReady} />
      <div className="art-shade" />
      {!src && item.poster && <Img className="art-poster-fallback" src={img(item.poster)} />}
      {logo && !logoBad ? (
        <LateLogo className="art-logo" instant={cachedAtMount.current} show={cachedAtMount.current || ready === src} src={img(logo)} alt={item.title} onError={() => setLogoBad(true)} />
      ) : (!logo && logoDone) || logoBad ? (
        <div className="art-title-fallback">{item.title}</div>
      ) : null}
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

// Poster images only load near the focus (they are full-size originals). Once seen they stay loaded, but only the
// most recent KEEP posters are remembered, so long browsing sessions never pile up unbounded decoded originals.
const KEEP = 90
const seen = new Set()
function remember(url) {
  seen.delete(url)
  seen.add(url)
  while (seen.size > KEEP) seen.delete(seen.values().next().value)
}
export function Poster({ it, near, focus, lit }) {
  const url = img(it.poster)
  useEffect(() => { if (near && url) remember(url) })
  const src = near || seen.has(url) ? url : undefined
  const [bad, setBad] = useState(false)
  useEffect(() => setBad(false), [url])
  return (
    <div className={'poster focusable' + (focus ? ' focus' : '') + (lit ? ' lit' : '')}>
      {src && !bad ? <img src={src} alt="" decoding="async" onError={() => setBad(true)} /> : (!url || bad) && <span className="poster-fallback">{it.title}</span>}
    </div>
  )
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
  const retry = useRef(onRetry)
  retry.current = onRetry
  // Quietly try again by itself: when the connection returns, and every 8s while the error is showing.
  useEffect(() => {
    if (!error || !onRetry) return
    const again = () => retry.current && retry.current()
    const t = setInterval(again, 8000)
    window.addEventListener('online', again)
    return () => { clearInterval(t); window.removeEventListener('online', again) }
  }, [error, !!onRetry])
  return (
    <div className="center-note">
      {error ? (
        <>
          <div>Can't load this right now.</div>
          <div className="btn retry" onClick={onRetry}>Try again</div>
        </>
      ) : (
        <div className="pulse">Loading</div>
      )}
    </div>
  )
}
