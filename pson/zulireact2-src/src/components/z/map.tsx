// @ts-nocheck
/* Company map (MapLibre GL 6, BSD-3; tiles from OpenFreeMap, free, attribution kept). Lazy-loaded on first open.
   Fixed to the "Zuli blue" variant with Will's last panel values: opens inline under the overview, pin marker, house
   numbers, flat 3D buildings, zoom 17, pitch 60, bearing −20, fly-in, terrain. Dark mode swaps Positron for Dark.
   No maps on person pages. "Open in Google/Apple Maps" search by the address text, not coordinates. */
import { useEffect, useRef, useState } from 'react'
import { MapPin, ExternalLink } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { T, reducedMotion } from '@/lib/tweaks'
import { cn } from '@/lib/utils'

const BLUE = '#245091'
const geoCache = {}
export async function geocode(pc) {
  const k = String(pc || '').toUpperCase().replace(/\s+/g, '')
  if (!k) return null
  if (geoCache[k] !== undefined) return geoCache[k]
  try {
    let r = await fetch('https://api.postcodes.io/postcodes/' + k)
    if (r.status === 404) r = await fetch('https://api.postcodes.io/terminated_postcodes/' + k)
    const j = r.ok ? (await r.json()).result : null
    geoCache[k] = j && j.latitude != null ? [j.longitude, j.latitude] : null
  } catch { geoCache[k] = null }
  return geoCache[k]
}
let mlP = null
const loadML = () => (mlP ||= Promise.all([import('maplibre-gl'), import('maplibre-gl/dist/maplibre-gl-worker.mjs?url'), import('maplibre-gl/dist/maplibre-gl.css')]).then(([m, w]) => { const M = m.default || m; try { M.setWorkerUrl(w.default) } catch { /* older API */ } return M }))

/* Search links: the address as typed on the register, so Google/Apple show the place name and the right entrance. */
export const mapsLinks = (address) => { const q = encodeURIComponent(address || ''); return { google: 'https://www.google.com/maps/search/?api=1&query=' + q, apple: 'https://maps.apple.com/?q=' + q } }

function theme(map, dark) {
  const L = map.getStyle().layers
  const sp = (id, p, v) => { try { map.setPaintProperty(id, p, v) } catch { /* layer lacks prop */ } }
  const vis = (id, on) => { try { map.setLayoutProperty(id, 'visibility', on ? 'visible' : 'none') } catch { /* ignore */ } }
  for (const l of L) {
    const sl = l['source-layer'] || ''
    if (!dark) {
      if (l.id === 'background') sp(l.id, 'background-color', '#eef2f8')
      if (sl === 'water' && l.type === 'fill') sp(l.id, 'fill-color', '#c9d6ea')
      if (l.type === 'line' && sl === 'transportation' && !/casing/.test(l.id)) sp(l.id, 'line-color', '#ffffff')
      if ((sl === 'park' || sl === 'landcover') && l.type === 'fill') sp(l.id, 'fill-color', '#dfe7f2')
      if (l.type === 'symbol') { sp(l.id, 'text-color', '#33507a'); sp(l.id, 'text-halo-color', '#eef2f8') }
    }
    if (sl === 'housenumber') vis(l.id, true)
    if (sl === 'poi') vis(l.id, false)
  }
  if (map.getLayer('building-3d')) map.removeLayer('building-3d')
  if (map.getLayer('building')) vis('building', false)
  const lab = L.find((l) => l.type === 'symbol')?.id
  try {
    map.addLayer({ id: 'z-b3d', type: 'fill-extrusion', source: 'openmaptiles', 'source-layer': 'building', minzoom: 13, filter: ['!=', ['get', 'hide_3d'], true],
      paint: { 'fill-extrusion-color': dark ? '#33415c' : '#cfd8e8', 'fill-extrusion-height': ['coalesce', ['get', 'render_height'], 5], 'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0], 'fill-extrusion-opacity': 1, 'fill-extrusion-vertical-gradient': true } }, lab)
    map.setLight({ anchor: 'viewport', color: '#ffffff', intensity: 0.35 })
  } catch (e) { console.warn('3D buildings', e) }
  try {
    map.addSource('z-dem', { type: 'raster-dem', tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'], encoding: 'terrarium', tileSize: 256, maxzoom: 14, attribution: 'Terrain: Mapzen / AWS Terrain Tiles' })
    map.addLayer({ id: 'z-hs', type: 'hillshade', source: 'z-dem', paint: { 'hillshade-shadow-color': '#33507a', 'hillshade-exaggeration': 0.5 } }, lab)
    map.setTerrain({ source: 'z-dem', exaggeration: 1.5 })
  } catch (e) { console.warn('terrain', e) }
}

export function MapView({ postcode, address, height = 320 }) {
  const el = useRef(null)
  const [st, setSt] = useState('loading')
  const dark = document.documentElement.classList.contains('dark')
  useEffect(() => {
    let map, live = true
    ;(async () => {
      const [M, at] = await Promise.all([loadML(), geocode(postcode)])
      if (!live) return
      if (!at) { setSt('nogeo'); return }
      const intro = !reducedMotion(), z = T.mapZoom, pitch = T.mapPitch, bearing = T.mapBearing
      map = new M.Map({ container: el.current, style: 'https://tiles.openfreemap.org/styles/' + (dark ? 'dark' : 'positron'), center: at, zoom: intro ? 11 : z, pitch: intro ? 0 : pitch, bearing: intro ? 0 : bearing, maxPitch: 70,
        cooperativeGestures: true, attributionControl: { compact: true } })
      map.addControl(new M.NavigationControl({ visualizePitch: true }), 'top-right')
      map.on('style.load', () => theme(map, dark))
      new M.Marker({ color: BLUE }).setLngLat(at).addTo(map)
      map.once('load', () => { if (!live) return; setSt('ok'); if (intro) map.flyTo({ center: at, zoom: z, pitch, bearing, duration: 2200, essential: false }) })
      map.on('error', (e) => console.warn('map', e && e.error))
    })().catch((e) => { console.error(e); live && setSt('err') })
    return () => { live = false; try { map && map.remove() } catch { /* ignore */ } }
  }, [postcode, dark])
  const ln = mapsLinks(address)
  return <div className="grid gap-2">
    <div className="relative overflow-hidden rounded-md border bg-muted" style={{ height }}>
      <div ref={el} style={{ position: 'absolute', inset: 0 }} />
      {st === 'loading' ? <div className="absolute inset-0 grid place-items-center text-sm text-muted-foreground">Loading map…</div> : null}
      {st === 'nogeo' ? <div className="absolute inset-0 grid place-items-center p-4 text-center text-sm text-muted-foreground">Couldn't place postcode {postcode || '(none)'} on the map.</div> : null}
      {st === 'err' ? <div className="absolute inset-0 grid place-items-center text-sm text-muted-foreground">The map couldn't load.</div> : null}
    </div>
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs"><a className="inline-flex items-center gap-1 text-muted-foreground underline-offset-4 hover:underline" target="_blank" rel="noopener" href={ln.google}>Open in Google Maps<ExternalLink className="size-3" /></a><a className="inline-flex items-center gap-1 text-muted-foreground underline-offset-4 hover:underline" target="_blank" rel="noopener" href={ln.apple}>Open in Apple Maps<ExternalLink className="size-3" /></a></div>
  </div>
}

/* The Map button that leads the address line: MapPin + "Map". Toggles the inline map under the overview. */
export function MapButton({ open, onToggle, className = '' }) {
  return <Button variant="outline" size="xs" className={cn('align-middle', className)} aria-label="Show the registered office on a map" aria-expanded={!!open} onClick={() => onToggle(!open)}><MapPin />Map</Button>
}
