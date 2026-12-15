// App settings, kept in localStorage. Simple key/value object; Compose equivalent: SharedPreferences / DataStore.
import { useEffect, useState } from 'react'

const KEY = 'mirror.settings'
export const DEFAULTS = { sounds: true, volume: 0.5, soundSet: 'deep', greeting: true, name: 'Will', outline: false }
const listeners = new Set()

export function getSettings() {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || '{}') }
  } catch {
    return { ...DEFAULTS }
  }
}
export function setSetting(k, v) {
  const s = { ...getSettings(), [k]: v }
  try { localStorage.setItem(KEY, JSON.stringify(s)) } catch {}
  listeners.forEach((f) => f(s))
  return s
}
export function useSettings() {
  const [s, setS] = useState(getSettings)
  useEffect(() => {
    listeners.add(setS)
    return () => listeners.delete(setS)
  }, [])
  return s
}
