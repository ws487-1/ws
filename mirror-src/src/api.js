// TMDB data layer. Every call the app makes is in this file (see README.md for the list).
import { TMDB_KEY } from './config.js'

const API = 'https://api.themoviedb.org/3'
const IMG = 'https://image.tmdb.org/t/p/'
const isV4 = TMDB_KEY.startsWith('eyJ') // v4 read token -> Bearer header, otherwise v3 api_key

// Max resolution only: every image in the app is TMDB "original".
export const img = (path) => (path ? IMG + 'original' + path : null)

// Fire-and-forget image warm-up so focus moves never wait on the network.
const warmed = new Set()
const held = []
export function preload(url) {
  if (!url || warmed.has(url)) return
  warmed.add(url)
  const i = new Image()
  i.decoding = 'async'
  i.src = url
  held.push(i)
  if (held.length > 120) warmed.delete(held.shift().src)
}

const cache = new Map()
export function tmdb(path, params = {}) {
  const url = new URL(API + path)
  if (!isV4) url.searchParams.set('api_key', TMDB_KEY)
  url.searchParams.set('language', 'en-GB')
  url.searchParams.set('include_adult', 'false')
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v)
  const key = url.toString()
  if (!cache.has(key)) {
    const p = fetch(key, isV4 ? { headers: { Authorization: 'Bearer ' + TMDB_KEY } } : undefined).then((r) => {
      if (!r.ok) throw new Error('TMDB ' + r.status)
      return r.json()
    })
    p.catch(() => cache.delete(key))
    cache.set(key, p)
  }
  return cache.get(key)
}

let genreMap = null
async function genres() {
  if (!genreMap) {
    const [m, t] = await Promise.all([tmdb('/genre/movie/list'), tmdb('/genre/tv/list')])
    genreMap = {}
    for (const g of [...m.genres, ...t.genres]) genreMap[g.id] = g.name
  }
  return genreMap
}

const year = (d) => (d ? String(d).slice(0, 4) : '')

// One shape for every poster / card in the app.
export function normalize(x, type) {
  const t = x.media_type || type
  return {
    id: x.id,
    type: t,
    title: x.title || x.name || '',
    year: year(x.release_date || x.first_air_date),
    overview: x.overview || '',
    poster: x.poster_path,
    backdrop: x.backdrop_path,
    rating: x.vote_average || 0,
    genres: x._genres || [],
    genreIds: x.genre_ids || [],
  }
}

// Browse sections. 'all' only feeds the previews on the menu screen.
const SECTIONS = {
  movie: { label: 'Movies', rows: [
    { id: 'trending', title: 'Trending', path: '/trending/movie/week', type: 'movie' },
    { id: 'popular', title: 'Popular', path: '/movie/popular', type: 'movie', params: { region: 'GB' } },
    { id: 'top', title: 'Top rated', path: '/movie/top_rated', type: 'movie', params: { region: 'GB' } },
    { id: 'now', title: 'In cinemas', path: '/movie/now_playing', type: 'movie', params: { region: 'GB' } },
  ] },
  tv: { label: 'TV', rows: [
    { id: 'trending', title: 'Trending', path: '/trending/tv/week', type: 'tv' },
    { id: 'popular', title: 'Popular', path: '/tv/popular', type: 'tv' },
    { id: 'top', title: 'Top rated', path: '/tv/top_rated', type: 'tv' },
    { id: 'air', title: 'On the air', path: '/tv/on_the_air', type: 'tv' },
  ] },
  all: { label: 'Mirror', rows: [{ id: 'trending', title: 'Trending', path: '/trending/all/week', type: null }] },
}
const browseCache = {}
export const peekBrowse = (s) => browseCache[s] || null

export async function getBrowse(section) {
  if (browseCache[section]) return browseCache[section]
  const def = SECTIONS[section]
  const [g, ...res] = await Promise.all([genres(), ...def.rows.map((r) => tmdb(r.path, r.params))])
  const rows = def.rows.map((r, i) => ({
    id: r.id,
    title: r.title,
    label: def.label,
    items: res[i].results
      .filter((x) => x.poster_path && x.backdrop_path && (x.media_type || r.type) !== 'person')
      .slice(0, 18)
      .map((x) => {
        const n = normalize(x, r.type)
        n.genres = n.genreIds.map((id) => g[id]).filter(Boolean).slice(0, 3)
        return n
      }),
  }))
  browseCache[section] = rows
  return rows
}

// Title logo (transparent PNG) for the focused item; null when TMDB has none.
const logoCache = new Map() // "type:id" -> path | null
export const peekLogo = (it) => logoCache.get(it.type + ':' + it.id) // undefined = not fetched yet
export async function getLogo(type, id) {
  const k = type + ':' + id
  if (logoCache.has(k)) return logoCache.get(k)
  const d = await tmdb('/' + type + '/' + id + '/images', { include_image_language: 'en,null' })
  const logos = (d.logos || []).filter((l) => l.file_path && !l.file_path.endsWith('.svg'))
  logos.sort((a, b) => (b.iso_639_1 === 'en') - (a.iso_639_1 === 'en') || b.vote_average - a.vote_average)
  const p = logos[0]?.file_path || null
  logoCache.set(k, p)
  return p
}

// Warm the backdrop and the logo (file and image) of an item.
export async function warm(it) {
  preload(img(it.backdrop))
  try {
    preload(img(await getLogo(it.type, it.id)))
  } catch (e) {}
}

function certification(d, type) {
  try {
    if (type === 'movie') {
      for (const c of ['GB', 'US']) {
        const r = d.release_dates.results.find((x) => x.iso_3166_1 === c)
        const cert = r?.release_dates.find((x) => x.certification)?.certification
        if (cert) return cert
      }
    } else {
      for (const c of ['GB', 'US']) {
        const r = d.content_ratings.results.find((x) => x.iso_3166_1 === c)
        if (r?.rating) return r.rating
      }
    }
  } catch (e) {}
  return ''
}

export async function getDetails(type, id) {
  const append = type === 'movie' ? 'credits,images,recommendations,similar,release_dates' : 'credits,images,recommendations,similar,content_ratings'
  const d = await tmdb('/' + type + '/' + id, { append_to_response: append, include_image_language: 'en,null' })
  const logos = (d.images?.logos || []).filter((l) => l.file_path && !l.file_path.endsWith('.svg'))
  logos.sort((a, b) => (b.iso_639_1 === 'en') - (a.iso_639_1 === 'en') || b.vote_average - a.vote_average)
  const crew = d.credits?.crew || []
  const uniq = (a) => [...new Set(a)]
  const cast = (d.credits?.cast || []).filter((c) => c.profile_path).slice(0, 12)
  const seasons = (d.seasons || []).filter((s) => s.season_number > 0 && s.episode_count > 0)
  return {
    ...normalize(d, type),
    genres: (d.genres || []).map((g) => g.name),
    genreIds: (d.genres || []).map((g) => g.id),
    tagline: d.tagline || '',
    runtime: type === 'movie' ? d.runtime || 0 : d.episode_run_time?.[0] || 0,
    cert: certification(d, type),
    logo: logos[0]?.file_path || null,
    cast: cast.map((c) => ({ id: c.id, name: c.name, role: c.character, photo: c.profile_path })),
    directors: type === 'movie' ? uniq(crew.filter((c) => c.job === 'Director').map((c) => c.name)) : (d.created_by || []).map((c) => c.name),
    writers: uniq(crew.filter((c) => c.department === 'Writing').map((c) => c.name)).slice(0, 3),
    similar: pickMoreLike(d, type),
    seasons: seasons.length ? seasons : d.seasons || [],
    seasonCount: d.number_of_seasons || 0,
    lastYear: year(d.last_air_date),
    status: d.status || '',
    language: d.spoken_languages?.[0]?.english_name || '',
  }
}

// More like this (round 6, point 7).
// TMDB /similar is keyword/genre matching and is dominated by obscure titles (e.g. Infinity War -> Starcrash, Go! Go! Ackman),
// which is what this row used to show. /recommendations is built from user behaviour and is far better, so it comes first;
// /similar is only a fallback. Candidates are filtered (artwork required, enough votes), scored by source rank, shared
// genres, rating and popularity, de-duplicated, and topped up with genre discovery if still short.
const withGenres = (n) => { (genreNames ||= genres()).then((g) => { n.genres = n.genreIds.map((id) => g[id]).filter(Boolean).slice(0, 3) }).catch(() => {}); return n }
let genreNames = null
const MORE_N = 16
const BAD_TV_GENRES = [10767, 10763, 10764, 10766, 10762] // talk, news, reality, soap, kids
function pickMoreLike(d, type) {
  const mine = new Set((d.genres || []).map((g) => g.id))
  const mineAnim = mine.has(16) || mine.has(10762)
  const recs = d.recommendations?.results || []
  const sims = d.similar?.results || []
  const minVotes = type === 'movie' ? 300 : 80
  const pool = new Map()
  const add = (x, source, rank) => {
    if (!x || x.id === d.id || !x.backdrop_path || !x.poster_path) return
    const k = x.id
    const prev = pool.get(k)
    if (prev) { if (source === 'rec' && prev.source !== 'rec') { prev.source = 'rec'; prev.rank = rank } return }
    pool.set(k, { x, source, rank })
  }
  recs.forEach((x, i) => add(x, 'rec', i))
  sims.forEach((x, i) => add(x, 'sim', i))
  const score = ({ x, source, rank }) => {
    const g = x.genre_ids || []
    const shared = g.filter((id) => mine.has(id)).length
    const overlap = mine.size ? shared / mine.size : 0
    let s = source === 'rec' ? 3.2 - Math.min(rank, 20) * 0.06 : 0.6 - Math.min(rank, 20) * 0.02
    s += overlap * 1.6
    s += Math.log10(1 + (x.vote_count || 0)) * 0.35
    s += Math.log10(1 + (x.popularity || 0)) * 0.25
    s += Math.max(0, (x.vote_average || 0) - 5) * 0.12
    if (type === 'tv' && g.some((id) => BAD_TV_GENRES.includes(id))) s -= 3
    // Cartoons only belong next to cartoons.
    if (!mineAnim && (g.includes(16) || g.includes(10762))) s -= 2.5
    return s
  }
  const all = [...pool.values()]
  const ok = (c, votes) => (c.x.vote_count || 0) >= votes && (c.x.vote_average || 0) >= 5
  let chosen = all.filter((c) => ok(c, minVotes))
  if (chosen.length < 8) chosen = all.filter((c) => ok(c, Math.round(minVotes / 4)))
  if (chosen.length < 6) chosen = all.filter((c) => (c.x.vote_count || 0) >= 10)
  chosen.sort((a, b) => score(b) - score(a))
  return chosen.slice(0, MORE_N).map((c) => withGenres(normalize(c.x, type)))
}

// If the combined list is short (niche titles), top up with popular titles sharing the main genre.
export async function moreLikeFallback(d, type, have) {
  if (have.length >= 8) return have
  const gid = (d.genreIds && d.genreIds[0]) || null
  if (!gid) return have
  try {
    const r = await tmdb('/discover/' + type, { with_genres: gid, sort_by: 'popularity.desc', 'vote_count.gte': type === 'movie' ? 300 : 80 })
    const seen = new Set(have.map((h) => h.id).concat([d.id]))
    const anim = (d.genreIds || []).includes(16)
  const extra = (r.results || []).filter((x) => x.backdrop_path && x.poster_path && !seen.has(x.id) && (anim || !(x.genre_ids || []).includes(16))).map((x) => withGenres(normalize(x, type)))
    return have.concat(extra).slice(0, MORE_N)
  } catch {
    return have
  }
}

export async function getSeason(tvId, n) {
  const d = await tmdb('/tv/' + tvId + '/season/' + n)
  return (d.episodes || []).map((e) => ({
    n: e.episode_number,
    season: e.season_number,
    name: e.name,
    still: e.still_path,
    overview: e.overview || '',
    runtime: e.runtime || 0,
    aired: e.air_date || '',
  }))
}


// ---------- Catalogs (Movies / TV browse rows) ----------
// Each row: { id, title, path, type, params }. Rows load on demand (lazy) and page to the right.
const G_MOVIE = [['Action', 28], ['Comedy', 35], ['Sci-Fi', 878], ['Thriller', 53], ['Horror', 27], ['Drama', 18], ['Animation', 16], ['Crime', 80], ['Romance', 10749], ['Documentary', 99], ['Adventure', 12], ['Fantasy', 14]]
const G_TV = [['Drama', 18], ['Comedy', 35], ['Crime', 80], ['Sci-Fi & Fantasy', 10765], ['Mystery', 9648], ['Animation', 16], ['Action & Adventure', 10759], ['Documentary', 99], ['Reality', 10764], ['Family', 10751]]
export function catalogRows(section) {
  if (section === 'movie') return [
    { id: 'trending', title: 'Trending', path: '/trending/movie/week', type: 'movie' },
    { id: 'popular', title: 'Popular', path: '/movie/popular', type: 'movie', params: { region: 'GB' } },
    { id: 'top', title: 'Top rated', path: '/movie/top_rated', type: 'movie', params: { region: 'GB' } },
    { id: 'now', title: 'In cinemas', path: '/movie/now_playing', type: 'movie', params: { region: 'GB' } },
    { id: 'upcoming', title: 'Upcoming', path: '/movie/upcoming', type: 'movie', params: { region: 'GB' } },
    ...G_MOVIE.map(([n, id]) => ({ id: 'g' + id, title: n, path: '/discover/movie', type: 'movie', params: { with_genres: id, sort_by: 'popularity.desc', 'vote_count.gte': 50 } })),
  ]
  return [
    { id: 'trending', title: 'Trending', path: '/trending/tv/week', type: 'tv' },
    { id: 'popular', title: 'Popular', path: '/tv/popular', type: 'tv' },
    { id: 'top', title: 'Top rated', path: '/tv/top_rated', type: 'tv' },
    { id: 'air', title: 'On the air', path: '/tv/on_the_air', type: 'tv' },
    { id: 'today', title: 'Airing today', path: '/tv/airing_today', type: 'tv' },
    ...G_TV.map(([n, id]) => ({ id: 'g' + id, title: n, path: '/discover/tv', type: 'tv', params: { with_genres: id, sort_by: 'popularity.desc', 'vote_count.gte': 30 } })),
  ]
}

const usable = (x, type) => x.poster_path && x.backdrop_path && (x.media_type || type) !== 'person'

// One page of a catalog row. Returns { items, page, totalPages }.
export async function getRowPage(def, page = 1) {
  const [g, d] = await Promise.all([genres(), tmdb(def.path, { ...(def.params || {}), page })])
  return {
    page,
    totalPages: Math.min(d.total_pages || 1, 20),
    items: (d.results || []).filter((x) => usable(x, def.type)).map((x) => {
      const n = normalize(x, def.type)
      n.genres = n.genreIds.map((id) => g[id]).filter(Boolean).slice(0, 3)
      return n
    }),
  }
}

// ---------- Search ----------
// Movies, TV and people matching q. People need a profile photo.
export async function searchMulti(q) {
  const [g, d] = await Promise.all([genres(), tmdb('/search/multi', { query: q })])
  const out = []
  for (const x of d.results || []) {
    if (x.media_type === 'person') {
      if (x.profile_path) out.push({ id: x.id, type: 'person', title: x.name, profile: x.profile_path, knownFor: (x.known_for || []).map((k) => k.title || k.name).filter(Boolean).slice(0, 3), backdrop: (x.known_for || []).find((k) => k.backdrop_path)?.backdrop_path || null })
    } else if ((x.media_type === 'movie' || x.media_type === 'tv') && x.poster_path) {
      const n = normalize(x, x.media_type)
      n.genres = n.genreIds.map((id) => g[id]).filter(Boolean).slice(0, 3)
      out.push(n)
    }
  }
  return out
}
export async function getTrendingAll() {
  const [g, d] = await Promise.all([genres(), tmdb('/trending/all/week')])
  return (d.results || []).filter((x) => usable(x, null)).map((x) => {
    const n = normalize(x, x.media_type)
    n.genres = n.genreIds.map((id) => g[id]).filter(Boolean).slice(0, 3)
    return n
  })
}

// ---------- People ----------
export async function getPerson(id) {
  const [g, p] = await Promise.all([genres(), tmdb('/person/' + id, { append_to_response: 'combined_credits' })])
  const credits = (p.combined_credits?.cast || []).concat((p.combined_credits?.crew || []).filter((c) => ['Director', 'Creator', 'Writer', 'Screenplay'].includes(c.job)))
  const seen = new Set()
  const all = []
  for (const c of credits) {
    const t = c.media_type
    if (t !== 'movie' && t !== 'tv') continue
    const k = t + ':' + c.id
    if (seen.has(k)) continue
    seen.add(k)
    const n = normalize(c, t)
    n.genres = n.genreIds.map((id) => g[id]).filter(Boolean).slice(0, 3)
    n.popularity = c.popularity || 0
    n.date = c.release_date || c.first_air_date || ''
    n.role = c.character && c.character !== 'Self' && !/^Self\b/.test(c.character) ? c.character : c.character ? 'Self' : c.job || ''
    const ids = c.genre_ids || []
    n.talk = ids.some((id) => id === 10767 || id === 10763)
    n.self = !!c.character && (/^(self|himself|herself|themselves)\b/i.test(c.character.trim()) || c.character.trim().toLowerCase() === (p.name || '').toLowerCase())
    // TV appearances as themselves, talk shows and news are hidden from the TV row
    n.hiddenTv = t === 'tv' && (n.self || n.talk || (ids.includes(10764) && n.self))
    all.push(n)
  }
  const known = [...all].filter((x) => !x.talk && x.role !== 'Self').sort((a, b) => b.popularity - a.popularity)
  return {
    id: p.id,
    name: p.name,
    bio: p.biography || '',
    born: p.birthday || '',
    died: p.deathday || '',
    place: p.place_of_birth || '',
    department: p.known_for_department || '',
    profile: p.profile_path,
    backdrop: known.find((k) => k.backdrop)?.backdrop || null,
    knownFor: (known.filter((k) => k.backdrop).length ? known.filter((k) => k.backdrop) : known).slice(0, 6),
    movies: all.filter((x) => x.type === 'movie'),
    tv: all.filter((x) => x.type === 'tv' && !x.hiddenTv),
    // Round 6: one mixed filmography, movies and series together, talk/news/reality and 'Self' appearances removed.
    credits: all.filter((x) => !x.talk && !x.self && !(x.genreIds || []).includes(10764)),
  }
}
