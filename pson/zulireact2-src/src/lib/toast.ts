// @ts-nocheck
/* Toast helpers (Sonner, MIT): default style, 3 seconds, Undo/View actions where offered. */
import { toast } from 'sonner'
import { T } from './tweaks'
export function note(msg, o: any = {}) {
  const opts: any = { description: o.description, duration: T.toastDur * 1000 }
  if (o.action) opts.action = o.action
  return o.kind === 'success' ? toast.success(msg, opts) : toast(msg, opts)
}
export { toast }
