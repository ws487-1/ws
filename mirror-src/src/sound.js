// UI sounds (Web Audio API). Buffers are decoded once and played through a shared gain node, so playback is
// immediate. The AudioContext is created/resumed on the first key press (browsers block audio before that).
// Events: nav (arrows), select (Enter), back (Backspace), type (search keyboard), greet, error (edge of a list).
import { getSettings } from './settings.js'

export const SETS = { deep: 'Deep', glass: 'Glass', pulse: 'Pulse' }
const EVENTS = ['nav', 'select', 'back', 'type', 'greet', 'error']
const BASE = import.meta.env.BASE_URL + 'sounds/'

let ctx = null
let master = null
const buffers = {} // 'set/event' -> AudioBuffer
let loading = null
let lastMove = 0

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return null
    ctx = new AC()
    master = ctx.createGain()
    master.connect(ctx.destination)
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {})
  return ctx
}

// Files are fetched as soon as the app loads (no audio context needed); they are decoded on the first key press.
const files = {}
function fetchAll() {
  for (const s of Object.keys(SETS)) for (const e of EVENTS) for (const ext of ['ogg', 'mp3']) {
    const url = BASE + s + '/' + e + '.' + ext
    files[url] = fetch(url).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error('sound ' + r.status)))).catch(() => null)
  }
}
fetchAll()
async function decode(url) {
  const b = await (files[url] || fetch(url).then((r) => r.arrayBuffer()))
  if (!b) throw new Error('sound missing')
  return ctx.decodeAudioData(b.slice(0))
}

export function preload() {
  if (!ensure() || loading) return loading
  loading = Promise.all(
    Object.keys(SETS).flatMap((s) =>
      EVENTS.map(async (e) => {
        try {
          buffers[s + '/' + e] = await decode(BASE + s + '/' + e + '.ogg')
        } catch {
          try { buffers[s + '/' + e] = await decode(BASE + s + '/' + e + '.mp3') } catch {}
        }
      }),
    ),
  )
  return loading
}

// Play an event. opts: set (override), force (ignore Sounds off, for the audition page), volume (override).
export function play(event, opts = {}) {
  const st = getSettings()
  if (!st.sounds && !opts.force) return
  if (!ensure()) return
  if (!loading) preload()
  const set = opts.set || (SETS[st.soundSet] ? st.soundSet : 'deep')
  if (!buffers[set + '/' + event]) {
    // still decoding (very first key): play as soon as it is ready, if that is within 400ms
    const t0 = performance.now()
    loading.then(() => { if (performance.now() - t0 < 400) play(event, { ...opts, late: true }) })
    return
  }
  start(buffers[set + '/' + event], event, st, opts)
}

function start(buf, event, st, opts) {
  const now = performance.now()
  if (event === 'nav' || event === 'type') {
    if (now - lastMove < 55) return // throttle held / repeated keys
    lastMove = now
  }
  master.gain.value = Math.max(0, Math.min(1, opts.volume ?? st.volume)) ** 1.5
  const src = ctx.createBufferSource()
  src.buffer = buf
  // small random pitch change so repeated navigation never sounds mechanical
  if (event === 'nav' || event === 'type') src.playbackRate.value = 1 + (Math.random() - 0.5) * 0.08
  src.connect(master)
  src.start()
}

// Map remote keys to sounds, app-wide. Called once from App.
export function installKeySounds() {
  const on = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return
    ensure()
    if (!loading) preload()
    if (e.repeat && !e.key.startsWith('Arrow')) return
    if (e.key.startsWith('Arrow')) play('nav')
    else if (e.key === 'Enter') play('select')
    else if (e.key === 'Backspace') play('back')
  }
  window.addEventListener('keydown', on, true)
  return () => window.removeEventListener('keydown', on, true)
}
