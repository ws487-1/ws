// Saved titles and recent searches, kept in localStorage.
import { useEffect, useState } from 'react'

const SAVED = 'mirror.saved'
const RECENT = 'mirror.recent'
const listeners = new Set()
const read = (k) => { try { return JSON.parse(localStorage.getItem(k) || '[]') } catch { return [] } }
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch {}; listeners.forEach((f) => f()) }
const same = (a, b) => a.type === b.type && a.id === b.id

export const getSaved = () => read(SAVED)
export const isSaved = (it) => !!it && getSaved().some((x) => same(x, it))
// Keep only what the cards need, so the list stays small.
const slim = (it) => ({ id: it.id, type: it.type, title: it.title, year: it.year, overview: it.overview, poster: it.poster, backdrop: it.backdrop, rating: it.rating, genres: it.genres || [] })
export function toggleSaved(it) {
  const list = getSaved()
  const on = list.some((x) => same(x, it))
  write(SAVED, on ? list.filter((x) => !same(x, it)) : [slim(it), ...list])
  return !on
}
export const clearSaved = () => write(SAVED, [])

export const getRecent = () => read(RECENT)
export function addRecent(q) {
  q = q.trim()
  if (!q) return
  write(RECENT, [q, ...getRecent().filter((x) => x.toLowerCase() !== q.toLowerCase())].slice(0, 8))
}
export const clearRecent = () => write(RECENT, [])

export function useLibrary() {
  const [, bump] = useState(0)
  useEffect(() => {
    const f = () => bump((n) => n + 1)
    listeners.add(f)
    return () => listeners.delete(f)
  }, [])
  return { saved: getSaved(), recent: getRecent() }
}
