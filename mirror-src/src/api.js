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
  if (held.length > 120) held.shift()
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
  const append = type === 'movie' ? 'credits,images,similar,release_dates' : 'credits,images,similar,content_ratings'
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
    tagline: d.tagline || '',
    runtime: type === 'movie' ? d.runtime || 0 : d.episode_run_time?.[0] || 0,
    cert: certification(d, type),
    logo: logos[0]?.file_path || null,
    cast: cast.map((c) => ({ id: c.id, name: c.name, role: c.character, photo: c.profile_path })),
    directors: type === 'movie' ? uniq(crew.filter((c) => c.job === 'Director').map((c) => c.name)) : (d.created_by || []).map((c) => c.name),
    writers: uniq(crew.filter((c) => c.department === 'Writing').map((c) => c.name)).slice(0, 3),
    similar: (d.similar?.results || []).filter((x) => x.backdrop_path && x.poster_path).slice(0, 12).map((x) => normalize(x, type)),
    seasons: seasons.length ? seasons : d.seasons || [],
    seasonCount: d.number_of_seasons || 0,
    lastYear: year(d.last_air_date),
    status: d.status || '',
    language: d.spoken_languages?.[0]?.english_name || '',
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
