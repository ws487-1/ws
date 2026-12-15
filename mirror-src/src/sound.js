// UI sounds (Web Audio API). Round 7: a single sound, the Deep set's navigation sound, is used for every action
// (navigate, select, back, typing, greeting). Buffers are decoded once and played through a shared gain node.
import { getSettings } from './settings.js'

const BASE = import.meta.env.BASE_URL + 'sounds/deep/nav.'

let ctx = null
let master = null
let buffer = null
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

async function fetchBuf(ext) {
  try {
    const r = await fetch(BASE + ext)
    if (!r.ok) return null
    return await r.arrayBuffer()
  } catch {
    return null
  }
}

export function preload() {
  if (!ensure() || loading) return loading
  loading = (async () => {
    for (const ext of ['ogg', 'mp3']) {
      const b = await fetchBuf(ext)
      if (!b) continue
      try { buffer = await ctx.decodeAudioData(b.slice(0)); break } catch {}
    }
  })()
  return loading
}
preload()

// Play the sound. opts: force (ignore Sounds off), volume (override).
export function play(event, opts = {}) {
  const st = getSettings()
  if (!st.sounds && !opts.force) return
  if (!ensure()) return
  if (!buffer) {
    const t0 = performance.now()
    preload().then(() => { if (buffer && performance.now() - t0 < 400) play(event, { ...opts, late: true }) })
    return
  }
  const now = performance.now()
  if (now - lastMove < 55 && !opts.late) return // throttle held / repeated keys
  lastMove = now
  master.gain.value = Math.max(0, Math.min(1, opts.volume ?? st.volume)) ** 1.5
  const src = ctx.createBufferSource()
  src.buffer = buffer
  src.connect(master)
  src.start()
}

// Map remote keys to the sound, app-wide. Called once from App.
export function installKeySounds() {
  const on = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return
    ensure()
    if (e.repeat && !e.key.startsWith('Arrow')) return
    if (e.key.startsWith('Arrow') || e.key === 'Enter' || e.key === 'Backspace') play('nav')
  }
  window.addEventListener('keydown', on, true)
  return () => window.removeEventListener('keydown', on, true)
}
