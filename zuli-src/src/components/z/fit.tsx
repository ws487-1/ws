// @ts-nocheck
/* FitList (t434u, 10 Dec 2026): a list tile that shows as many rows as fit in the height the tile is given.
   Tiles in the overview grid are stretched to the tallest tile in their row (Officer changes beside Charges, Officers
   beside Deadlines), which used to leave empty space under a fixed 6 or 3 rows. The list never makes the tile taller than
   it was: `n` rows (the old fixed count) set its minimum height, anything beyond that only fills spare space.
   How: every row (up to n + 40) is laid out in a hidden, inert probe at the same width, so each row's real height is known
   (rows wrap differently at different widths); the visible list is the first `k` rows that end within the box's height.
   The footer (the "View all N …" link) sits below the box, so it is always inside the calculation. A ResizeObserver redoes
   it on any resize of the box or the probe (window resize, tile reflow, fonts loading). */
import { useLayoutEffect, useRef, useState } from 'react'

export function FitList({ items, n, render, footer = () => null, tag = 'div', listClass = 'divide-y' }: any) {
  const Tag = tag
  const box = useRef<HTMLDivElement>(null), probe = useRef<HTMLElement>(null)
  const total = items.length, cap = Math.min(total, n + 40), want = Math.min(n, total)
  const [fit, setFit] = useState({ k: want, minH: 0 })
  const k = Math.max(want, Math.min(fit.k, cap))
  useLayoutEffect(() => {
    const b = box.current, p = probe.current
    if (!b || !p || !cap) return
    const measure = () => {
      const top = p.getBoundingClientRect().top, rows = [...p.children] as HTMLElement[]
      const ends = rows.map((r) => r.getBoundingClientRect().bottom - top)
      const minH = Math.ceil(ends[want - 1] || 0), avail = b.clientHeight
      let c = 0; while (c < ends.length && ends[c] <= avail + 0.5) c++
      c = Math.max(c, want)
      setFit((o) => (o.k === c && o.minH === minH ? o : { k: c, minH }))
    }
    measure()
    const ro = new ResizeObserver(measure); ro.observe(b); ro.observe(p)
    return () => ro.disconnect()
  }, [cap, want, total])
  const rows = items.slice(0, cap)
  return <div className="flex min-h-0 flex-1 flex-col gap-3">
    <div ref={box} className="relative flex-1 overflow-hidden" style={{ minHeight: fit.minH || undefined }}>
      <Tag ref={probe} aria-hidden="true" inert className={'pointer-events-none invisible absolute inset-x-0 top-0 ' + listClass}>{rows.map((it, i) => render(it, i))}</Tag>
      <Tag className={'absolute inset-x-0 top-0 ' + listClass}>{rows.slice(0, k).map((it, i) => render(it, i))}</Tag>
    </div>
    {footer(k, total)}
  </div>
}
