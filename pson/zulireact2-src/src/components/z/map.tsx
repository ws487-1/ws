// @ts-nocheck
/* Company map. Consultation 5 (Will, 26 Nov): Google's keyless embed iframe in satellite view (t=k), registered office
   address as the query, no theming and nothing overlaid (Google's attribution is built into the iframe). MapLibre/Esri
   removed; earlier versions live in git history. Note: maps.google.com/maps?...&output=embed is Google's legacy keyless
   embed URL, not the documented Maps Embed API (which needs a key + billing account), so it could change without notice. */
import { MapPin, ExternalLink } from 'lucide-react'
import { Button } from '@/components/ui/button'

/* Search links: the address as typed on the register, so Google/Apple show the place name and the right entrance. */
export const mapsLinks = (address) => { const q = encodeURIComponent(address || ''); return { google: 'https://www.google.com/maps/search/?api=1&query=' + q, apple: 'https://maps.apple.com/?q=' + q } }

export const embedSrc = (address) => 'https://maps.google.com/maps?q=' + encodeURIComponent(address || '') + '&t=k&z=18&output=embed'

export function MapView({ address, height = 320 }) {
  const ln = mapsLinks(address)
  return <div className="grid gap-2">
    <iframe title={'Satellite map of ' + (address || 'the registered office')} width="100%" height={height} style={{ border: 0 }} className="block rounded-md" loading="lazy" allowFullScreen referrerPolicy="no-referrer-when-downgrade" src={embedSrc(address)} />
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs"><a className="inline-flex items-center gap-1 text-muted-foreground underline-offset-4 hover:underline" target="_blank" rel="noopener" href={ln.google}>Open in Google Maps<ExternalLink className="size-3" /></a><a className="inline-flex items-center gap-1 text-muted-foreground underline-offset-4 hover:underline" target="_blank" rel="noopener" href={ln.apple}>Open in Apple Maps<ExternalLink className="size-3" /></a></div>
  </div>
}

/* The Map button that leads the address line: MapPin + "Map". Toggles the inline map under the overview. */
export function MapButton({ open, onToggle, className = '' }) {
  return <Button variant="outline" size="xs" className={className} aria-label="Show the registered office on a map" aria-expanded={!!open} onClick={() => onToggle(!open)}><MapPin />Map</Button>
}
