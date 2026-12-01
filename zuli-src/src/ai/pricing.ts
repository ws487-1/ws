// @ts-nocheck
/* Anthropic list prices, copied from https://docs.claude.com/en/docs/about-claude/pricing on 1 Dec 2026 (UK). USD per
   million tokens. Cache writes and reads are priced per category exactly as the page lists them; web search is
   $10 per 1,000 searches (a failed search is not billed). Haiku 5.5 has a higher tier when one request's prompt
   (input + cache writes + cache reads) is over 100,000 tokens. */
export const PRICES_CHECKED = '1 Dec 2026'
export const PRICES_URL = 'https://docs.claude.com/en/docs/about-claude/pricing'
export const PRICES = {
  'claude-haiku-5-5': { name: 'Claude Haiku 5.5', in: 0.10, w5m: 0.125, w1h: 0.20, read: 0.01, out: 0.50,
    long: { over: 100000, in: 0.50, w5m: 0.625, w1h: 1.00, read: 0.05, out: 2.50 } },
  'claude-haiku-4-5-20251001': { name: 'Claude Haiku 4.5', in: 1, w5m: 1.25, w1h: 2, read: 0.10, out: 5 },
  'claude-sonnet-5': { name: 'Claude Sonnet 5', in: 2, w5m: 2.5, w1h: 4, read: 0.20, out: 10 },
}
export const SEARCH_USD = 10 / 1000
/* USD to GBP: ECB reference rate for 1 Dec 2026 via frankfurter (api.frankfurter.app). Fixed, so a price never moves. */
export const GBP_PER_USD = 0.76596
export const FX_DATE = '1 Dec 2026'

/* One API response's usage -> exact USD cost. usage is Anthropic's `usage` object (streaming: message_start merged with
   the cumulative message_delta). */
export function costOf(model, u) {
  const P = PRICES[model]; if (!P) return null
  const inTok = u.input_tokens || 0, read = u.cache_read_input_tokens || 0, out = u.output_tokens || 0
  const cc = u.cache_creation || null
  const w1h = cc ? cc.ephemeral_1h_input_tokens || 0 : 0
  const w5m = cc ? cc.ephemeral_5m_input_tokens || 0 : u.cache_creation_input_tokens || 0
  const writes = cc ? w5m + w1h : u.cache_creation_input_tokens || 0
  const prompt = inTok + writes + read
  const R = P.long && prompt > P.long.over ? P.long : P
  const searches = (u.server_tool_use && u.server_tool_use.web_search_requests) || 0
  const parts = { input: inTok * R.in / 1e6, cacheWrite: (w5m * R.w5m + w1h * R.w1h) / 1e6, cacheRead: read * R.read / 1e6, output: out * R.out / 1e6, search: searches * SEARCH_USD }
  const usd = parts.input + parts.cacheWrite + parts.cacheRead + parts.output + parts.search
  return { usd, parts, tokens: { input: inTok, cacheWrite: writes, cacheRead: read, output: out }, searches, longTier: R !== P }
}
export function addCost(a, b) {
  if (!a) return b; if (!b) return a
  const k = (o, p) => Object.fromEntries(Object.keys(o).map((x) => [x, (o[x] || 0) + (p[x] || 0)]))
  return { usd: a.usd + b.usd, parts: k(a.parts, b.parts), tokens: k(a.tokens, b.tokens), searches: a.searches + b.searches, longTier: a.longTier || b.longTier, requests: (a.requests || 1) + (b.requests || 1) }
}
/* Exact figure, never rounded to a cent. Haiku 5.5 cache reads cost $0.00000001 a token, so 8 decimal places is exact for
   every category; trailing zeros are trimmed (e.g. $0.0107342). GBP is the USD figure at the fixed rate, 6 places. */
export const fmtUsd = (v) => '$' + trim(v, 8)
export const fmtGbp = (v) => '£' + trim(v * GBP_PER_USD, 6)
function trim(v, dp) { if (!v) return '0'; return v.toFixed(dp).replace(/0+$/, '').replace(/\.$/, '') }
