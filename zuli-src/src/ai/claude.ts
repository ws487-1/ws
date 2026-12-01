// @ts-nocheck
/* Claude Messages API, called straight from the browser with the user's own key (saved in this browser's localStorage
   only, never in the repo). Streams one turn: Companies House record in the system prompt, Anthropic's server-side
   web_search tool, and a client-side companies_house tool. Each API response's `usage` is priced exactly (pricing.ts). */
import { costOf, addCost } from './pricing'
import { CH_TOOL, runChTool } from './context'

export const MODEL = 'claude-haiku-5-5'
/* Haiku 5.5 thinks by default (adaptive) and thinking bills as output, so run at low effort: Anthropic's recommended
   level for chat and short tool tasks. max_tokens leaves room for the thinking. */
export const EFFORT = 'low'
/* Same slot the old Prosper/Zuli web app used for its Claude key on wills.im, so a key saved back then carries over. */
export const KEY_SLOT = 'prosper.key.claude'
export const getKey = () => { let v = null; try { v = localStorage.getItem(KEY_SLOT) } catch { return '' } if (!v) return ''; try { const j = JSON.parse(v); return typeof j === 'string' ? j.trim() : '' } catch { return v.trim() } }
export const setKey = (k) => { try { if (k) localStorage.setItem(KEY_SLOT, JSON.stringify(String(k).trim())); else localStorage.removeItem(KEY_SLOT) } catch { /* blocked */ } }

export class ClaudeError extends Error { constructor(kind, msg, status) { super(msg); this.kind = kind; this.status = status } }
function friendly(status, body) {
  const m = (body && body.error && body.error.message) || ''
  if (/credit balance is too low/i.test(m)) return new ClaudeError('credit', 'Your Claude credit has run out, so Anthropic refused the request. Top up at platform.claude.com/settings/billing and ask again.', status)
  if (status === 401) return new ClaudeError('key', 'Anthropic rejected the key (401). Check it and save it again.', status)
  if (status === 403) return new ClaudeError('key', 'This key isn’t allowed to use the API (403).', status)
  if (status === 429) return new ClaudeError('rate', 'Anthropic’s rate limit was hit. Wait a moment and ask again.', status)
  if (status === 529 || status >= 500) return new ClaudeError('busy', 'Anthropic is overloaded right now. Try again in a minute.', status)
  return new ClaudeError('api', m || 'Claude returned an error (' + status + ').', status)
}

const TOOLS = [
  { type: 'web_search_20250305', name: 'web_search', max_uses: 1, user_location: { type: 'approximate', country: 'GB', timezone: 'Europe/London' } },
  CH_TOOL,
]

async function* sse(res) {
  const rd = res.body.getReader(), dec = new TextDecoder(); let buf = ''
  for (;;) {
    const { value, done } = await rd.read(); if (done) break
    buf += dec.decode(value, { stream: true }); let i
    while ((i = buf.indexOf('\n\n')) >= 0) {
      const chunk = buf.slice(0, i); buf = buf.slice(i + 2)
      const data = chunk.split('\n').filter((l) => l.startsWith('data:')).map((l) => l.slice(5).trim()).join('')
      if (data) { try { yield JSON.parse(data) } catch { /* partial */ } }
    }
  }
}

/* One streamed API request. Returns { content, usage, stop }. */
let autoCache = true /* top-level automatic prompt caching; switched off for the tab if the API ever rejects it */
async function request({ key, model, system, messages, signal, emit, step }) {
  let res
  for (let attempt = 0; attempt < 2; attempt++) {
    const body = { model, max_tokens: 2048, stream: true, output_config: { effort: EFFORT }, system: [{ type: 'text', text: system }], tools: TOOLS, messages }
    if (autoCache) body.cache_control = { type: 'ephemeral' }
    try {
      res = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', signal, headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' }, body: JSON.stringify(body) })
    } catch (e) { if (e.name === 'AbortError') throw e; throw new ClaudeError('network', 'Couldn’t reach Anthropic. Check your connection and try again.') }
    if (res.ok) break
    let b = null; try { b = await res.json() } catch { /* no body */ }
    if (res.status === 400 && autoCache && /cache_control/i.test((b && b.error && b.error.message) || '')) { autoCache = false; continue }
    throw friendly(res.status, b)
  }
  const content = [], json = {}; let usage = {}, stop = null
  for await (const ev of sse(res)) {
    if (ev.type === 'message_start') usage = Object.assign({}, ev.message.usage)
    else if (ev.type === 'content_block_start') {
      const b = Object.assign({}, ev.content_block); content[ev.index] = b
      if (b.type === 'text') { b.text = b.text || ''; emit({ type: 'text_start', step, index: ev.index }) }
      if (b.type === 'thinking') { b.thinking = b.thinking || ''; emit({ type: 'thinking', step }) }
      if (b.type === 'server_tool_use' || b.type === 'tool_use') { json[ev.index] = ''; emit({ type: b.type === 'tool_use' ? 'tool_start' : 'search_start', step, index: ev.index, name: b.name }) }
      if (b.type === 'web_search_tool_result') emit({ type: 'search_results', step, id: b.tool_use_id, results: Array.isArray(b.content) ? b.content.map((r) => ({ url: r.url, title: r.title })) : [], error: Array.isArray(b.content) ? null : b.content && b.content.error_code })
    } else if (ev.type === 'content_block_delta') {
      const b = content[ev.index], d = ev.delta
      if (d.type === 'text_delta') { b.text += d.text; emit({ type: 'text', step, index: ev.index, text: d.text }) }
      else if (d.type === 'citations_delta') { (b.citations = b.citations || []).push(d.citation); emit({ type: 'citation', step, index: ev.index, citation: d.citation }) }
      else if (d.type === 'input_json_delta') json[ev.index] += d.partial_json
      else if (d.type === 'thinking_delta') b.thinking += d.thinking
      else if (d.type === 'signature_delta') b.signature = (b.signature || '') + d.signature
    } else if (ev.type === 'content_block_stop') {
      const b = content[ev.index]
      if (b && (b.type === 'server_tool_use' || b.type === 'tool_use')) { try { b.input = json[ev.index] ? JSON.parse(json[ev.index]) : b.input || {} } catch { b.input = {} } emit({ type: b.type === 'tool_use' ? 'tool_input' : 'search_query', step, index: ev.index, id: b.id, input: b.input }) }
    } else if (ev.type === 'message_delta') {
      if (ev.delta && ev.delta.stop_reason) stop = ev.delta.stop_reason
      if (ev.usage) for (const [k, v] of Object.entries(ev.usage)) if (v != null) usage[k] = v
    } else if (ev.type === 'error') throw friendly(ev.error && ev.error.type === 'overloaded_error' ? 529 : 500, { error: ev.error })
  }
  /* The API rejects empty text blocks when they're sent back, so drop them (and never send back an empty turn). */
  const kept = content.filter((b) => b && !(b.type === 'text' && !b.text))
  return { content: kept.length ? kept : [{ type: 'text', text: '(no answer)' }], usage, stop }
}

/* A whole turn: loops over pause_turn and client tool calls (max 6 API requests). history already ends with the user's
   message; the assistant/tool messages are appended to it in place so the next turn sends them back unchanged (web
   search results must go back with their encrypted_content). */
export async function runTurn({ key, model = MODEL, system, history, signal, emit }) {
  let cost = null, last = null
  for (let step = 0; step < 6; step++) {
    const r = await request({ key, model, system, messages: history, signal, emit, step })
    const c = costOf(model, r.usage); c.requests = 1; c.usage = r.usage
    cost = cost ? Object.assign(addCost(cost, c), { usages: [...cost.usages, r.usage] }) : Object.assign(c, { usages: [r.usage] })
    emit({ type: 'cost', cost })
    history.push({ role: 'assistant', content: r.content }); last = r
    if (r.stop === 'pause_turn') continue
    if (r.stop === 'tool_use') {
      const calls = r.content.filter((b) => b.type === 'tool_use'), results = []
      for (const t of calls) {
        emit({ type: 'tool_run', id: t.id, input: t.input })
        try { const out = await runChTool(t.input || {}); emit({ type: 'tool_done', id: t.id, label: out.label }); results.push({ type: 'tool_result', tool_use_id: t.id, content: out.text }) }
        catch (e) { emit({ type: 'tool_done', id: t.id, label: 'Companies House lookup failed' }); results.push({ type: 'tool_result', tool_use_id: t.id, content: 'Lookup failed: ' + (e.message || e), is_error: true }) }
      }
      history.push({ role: 'user', content: results }); continue
    }
    break
  }
  return { cost, stop: last && last.stop }
}

/* After a turn: keep only the question and the final answer text. Old search results, thinking and tool round trips are
   dropped, so later questions don't pay to resend them (and the cached prefix stays stable). */
export function compactTurn(history, from) {
  const turn = history.slice(from), q = turn[0], asst = turn.filter((m) => m.role === 'assistant')
  const last = asst[asst.length - 1], text = last ? last.content.filter((b) => b.type === 'text').map((b) => b.text).join('').trim() : ''
  history.length = from
  history.push(q, { role: 'assistant', content: [{ type: 'text', text: text || '(no answer)' }] })
}
