// @ts-nocheck
/* Company map. Consultation 5 (Will, 26 Nov): Google's keyless embed iframe in satellite view (t=k), registered office
   address as the query, no theming and nothing overlaid (Google's attribution is built into the iframe). MapLibre/Esri
   removed; earlier versions live in git history. Note: maps.google.com/maps?...&output=embed is Google's legacy keyless
   embed URL, not the documented Maps Embed API (which needs a key + billing account), so it could change without notice. */
import { MapPin } from 'lucide-react'
import { Button } from '@/components/ui/button'

export const embedSrc = (address) => 'https://maps.google.com/maps?q=' + encodeURIComponent(address || '') + '&t=k&z=18&output=embed'

export function MapView({ address, height = 320 }) {
  /* Open in Google/Apple Maps links removed (t431u, 8 Dec 2026). */
  return <div className="grid gap-2">
    <iframe title={'Satellite map of ' + (address || 'the registered office')} width="100%" height={height} style={{ border: 0 }} className="block rounded-md" loading="lazy" allowFullScreen referrerPolicy="no-referrer-when-downgrade" src={embedSrc(address)} />
  </div>
}

/* The Map button that leads the address line: MapPin + "Map". Toggles the inline map under the overview. */
export function MapButton({ open, onToggle, className = '' }) {
  return <Button variant="outline" size="xs" className={className} aria-label="Show the registered office on a map" aria-expanded={!!open} onClick={() => onToggle(!open)}><MapPin />Map</Button>
}
