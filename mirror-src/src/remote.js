// The only input the app understands: a TV remote. Arrow keys, Enter (OK) and Escape (Back).
// Everything else is ignored, so the browser keeps its own shortcuts.
import { useEffect, useRef } from 'react'

const KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Enter: 'ok', Escape: 'back' }

// handler(key) with key in: 'up' | 'down' | 'left' | 'right' | 'ok' | 'back'. Only the active screen listens.
export function useRemote(active, handler) {
  const ref = useRef(handler)
  ref.current = handler
  useEffect(() => {
    if (!active) return
    const on = (e) => {
      const k = KEYS[e.key]
      if (!k || e.ctrlKey || e.metaKey || e.altKey) return
      e.preventDefault()
      ref.current(k)
    }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [active])
}

export const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n))
