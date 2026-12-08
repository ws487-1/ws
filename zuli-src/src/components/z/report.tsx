// @ts-nocheck
/* Report (WIP): builds the company PDF in the browser (react-pdf loaded on first click) and opens it in a new tab
   (Will's pick), where the browser's viewer can save or print it. All sections on, including former officers. */
import { useState } from 'react'
import { FileDown, LoaderCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { note } from '@/lib/toast'
import { cn } from '@/lib/utils'

export async function makeReport(number, win?) {
  const m = await import('@/pdf/build')
  const { blob, vm } = await m.buildReport(number, m.REPORT_OPTS)
  const url = URL.createObjectURL(blob), name = m.reportFilename(vm, 'name-number-date')
  if (win) win.location.href = url
  else { const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove() }
  setTimeout(() => URL.revokeObjectURL(url), 120000)
  return { name, tab: !!win }
}
/* The build-and-open action, shared by the Download report button and the actions menus (experiments). */
export function useReport(number) {
  const [busy, setBusy] = useState(false)
  const go = async () => {
    if (busy) return
    setBusy(true)
    /* A new tab has to be opened inside the click, or the browser blocks it; it's pointed at the PDF when ready. If the
       browser blocks it anyway, the PDF downloads instead. */
    const win = window.open('', '_blank')
    if (win) try { win.document.title = 'Building report…'; win.document.body.style.font = '14px system-ui'; win.document.body.textContent = 'Building the Zuli report…' } catch { /* cross-origin */ }
    try { const r = await makeReport(number, win); note(r.tab ? 'Report opened in a new tab' : 'Report downloaded', { kind: 'success', description: r.name }) }
    catch (e) { console.error(e); if (win) win.close(); note('Couldn\u2019t build the report', { description: e.message || String(e) }) }
    finally { setBusy(false) }
  }
  return { busy, go }
}
export function ReportButton({ number, className = '' }) {
  const { busy, go } = useReport(number)
  return <Button variant="outline" onClick={go} disabled={busy} className={cn(className)} title="Company report as a PDF (work in progress)">{busy ? <LoaderCircle className="animate-spin" /> : <FileDown />}{busy ? 'Building…' : 'Download report'}</Button>
}
