// @ts-nocheck
import { useEffect, useState } from 'react'
import { ApiError } from './data'
/* Runs an async loader when deps change; ignores stale results. */
/* peek: optional synchronous cache read; when it returns data the first render already has it (no placeholders). */
/* keep: while a reload runs after a deps change, keep the previous data (with loading: true) so the page can dim it in
   place instead of collapsing to a skeleton (Filing history filters and pager, t433u). */
export function useLoad<T>(fn: () => Promise<T>, deps: any[], peek?: () => T | undefined, keep = false) {
  const first = () => { const v = peek ? peek() : undefined; return v !== undefined ? { data: v, loading: false, cached: true } : { loading: true } }
  const [s, setS] = useState<{ data?: T; err?: any; loading: boolean; cached?: boolean }>(first)
  useEffect(() => {
    let live = true
    const v = peek ? peek() : undefined
    if (v !== undefined) { setS({ data: v, loading: false, cached: true }); return () => { live = false } }
    setS((o) => (keep && o.data !== undefined ? { data: o.data, loading: true, cached: true } : { loading: true }))
    fn().then((data) => live && setS({ data, loading: false }), (err) => { if (!(err instanceof ApiError)) console.error(err); if (live) setS({ err, loading: false }) })
    return () => { live = false }
  }, deps)
  return s
}
export const setTitle = (t?: string) => { document.title = t ? t + ' · Zuli' : 'Zuli' }
