// The only input the app understands: a TV remote. Arrow keys, Enter (OK) and Backspace (Back).
// Escape is deliberately NOT handled: in fullscreen the browser uses it to leave fullscreen, and it does nothing in the app.
// Backspace's browser default (history back) is prevented.
// Everything else is ignored, so the browser keeps its own shortcuts.
import { useEffect, useRef } from 'react'

const KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Enter: 'ok', Backspace: 'back' }

// handler(key) with key in: 'up' | 'down' | 'left' | 'right' | 'ok' | 'back'. Only the active screen listens.
export function useRemote(active, handler) {
  const ref = useRef(handler)
  ref.current = handler
  useEffect(() => {
    if (!active) return
    const on = (e) => {
      const k = KEYS[e.key]
      if (!k || e.ctrlKey || e.metaKey || e.altKey) return
      if (e.repeat && (k === 'ok' || k === 'back')) return
      e.preventDefault()
      ref.current(k)
    }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [active])
}

export const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n))
