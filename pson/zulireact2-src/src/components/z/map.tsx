// @ts-nocheck
/* Company map (MapLibre GL, BSD-3), lazy-loaded on first open. Consultation 5: plain satellite imagery, no theming
   (Esri World Imagery raster tiles, top-down, with Esri's required attribution always visible), the pin on the registered
   office. Same in light and dark. No maps on person pages. "Open in Google/Apple Maps" search by the address text.
   Licence note: Esri's public World Imagery endpoint is fine for development and light use with attribution; production use
   should go through a (free-tier) ArcGIS Location Platform account and key. See the consultation 5 report. */
import { useEffect, useRef, useState } from 'react'
import { MapPin, ExternalLink } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { reducedMotion } from '@/lib/tweaks'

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

const SAT = {
  version: 8,
  sources: { sat: { type: 'raster', tileSize: 256, maxzoom: 19, tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'],
    attribution: 'Powered by <a href="https://www.esri.com" target="_blank" rel="noopener">Esri</a> · Source: Esri, Vantor, Earthstar Geographics, and the GIS User Community' } },
  layers: [{ id: 'sat', type: 'raster', source: 'sat' }],
}
const ZOOM = 18

export function MapView({ postcode, address, height = 320 }) {
  const el = useRef(null)
  const [st, setSt] = useState('loading')
  useEffect(() => {
    let map, live = true
    ;(async () => {
      const [M, at] = await Promise.all([loadML(), geocode(postcode)])
      if (!live) return
      if (!at) { setSt('nogeo'); return }
      const intro = !reducedMotion()
      map = new M.Map({ container: el.current, style: SAT, center: at, zoom: intro ? 15 : ZOOM, maxZoom: 19, pitch: 0, bearing: 0, dragRotate: false, pitchWithRotate: false,
        cooperativeGestures: true, attributionControl: { compact: false } })
      map.touchZoomRotate.disableRotation()
      map.addControl(new M.NavigationControl({ showCompass: false }), 'top-right')
      new M.Marker({ color: BLUE }).setLngLat(at).addTo(map)
      map.once('load', () => { if (!live) return; setSt('ok'); if (intro) map.flyTo({ center: at, zoom: ZOOM, duration: 1400, essential: false }) })
      map.on('error', (e) => console.warn('map', e && e.error))
    })().catch((e) => { console.error(e); live && setSt('err') })
    return () => { live = false; try { map && map.remove() } catch { /* ignore */ } }
  }, [postcode])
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
  return <Button variant="outline" size="xs" className={className} aria-label="Show the registered office on a map" aria-expanded={!!open} onClick={() => onToggle(!open)}><MapPin />Map</Button>
}
