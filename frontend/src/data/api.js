// The one place the app reads data from.
// With VITE_API_URL set, data comes from the Java API. A static snapshot of the same answers ships with
// the website (public/data), so pages still work while the free server wakes up or if it is down.
import { distanceKm, filterPlaces, sortPlaces } from '../lib/places.js'

const API = import.meta.env.VITE_API_URL?.replace(/\/+$/, '')
const TIMEOUT_MS = 90_000 // a sleeping free server can take about a minute
export const hasApi = Boolean(API)
export const PAGE_SIZE = 24

async function getJson(url, signal) {
  const response = await fetch(url, {
    signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT_MS)]) : AbortSignal.timeout(TIMEOUT_MS),
  })
  if (!response.ok) {
    const error = new Error(`The server answered ${response.status}`)
    error.status = response.status
    throw error
  }
  return response.json()
}

const fromApi = (path, signal) => getJson(`${API}${path}`, signal)
const fromSnapshot = (path, signal) => getJson(`/data/${path}`, signal)

// The snapshot is loaded once and shared, so no single caller may cancel it.
let snapshot
const loadSnapshot = () => {
  snapshot ??= fromSnapshot('catalogue.json').catch((error) => {
    snapshot = undefined
    throw error
  })
  return snapshot
}

/** Lookups (districts, dynasties, eras, categories, stats) and every place in short form. */
export async function fetchCatalogue(signal) {
  if (hasApi) {
    const [lookups, places] = await Promise.all([fromApi('/api/lookups', signal), fromApi('/api/places/all', signal)])
    return { ...lookups, places, source: 'live' }
  }
  return { ...(await loadSnapshot()), source: 'saved' }
}

export async function fetchSavedCatalogue() {
  return { ...(await loadSnapshot()), source: 'saved' }
}

/** One place in full. A 404 from the server is final; other failures fall back to the saved copy. */
export async function fetchPlace(id, signal) {
  if (hasApi) {
    try {
      return await fromApi(`/api/places/${encodeURIComponent(id)}`, signal)
    } catch (error) {
      if (error.status === 404 || signal?.aborted) throw error
    }
  }
  return fromSnapshot(`places/${encodeURIComponent(id)}.json`, signal)
}

/** One page of search results. Uses the server when it is up, otherwise filters the saved copy. */
export async function searchPlaces(query, catalogue, signal) {
  const page = Number(query.page) || 1
  if (hasApi && catalogue.source === 'live') {
    const params = new URLSearchParams()
    for (const key of ['q', 'district', 'category', 'dynasty', 'era', 'sort']) if (query[key]) params.set(key, query[key])
    if (query.unesco) params.set('unesco', 'true')
    if (query.visited) params.set('visited', 'true')
    params.set('page', page)
    params.set('size', PAGE_SIZE)
    return fromApi(`/api/places?${params}`, signal)
  }
  const matches = sortPlaces(filterPlaces(catalogue.places, query), query.sort, query.q)
  return {
    items: matches.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    page,
    size: PAGE_SIZE,
    total: matches.length,
    totalPages: Math.ceil(matches.length / PAGE_SIZE),
  }
}

/** Places near a point, nearest first. Worked out locally: the list of places is already loaded. */
export function placesNear(places, point, { radiusKm = 60, limit = 6, exclude } = {}) {
  return places
    .filter((p) => p.id !== exclude)
    .map((p) => ({ ...p, distanceKm: Math.round(distanceKm(point, p.coordinates) * 10) / 10 }))
    .filter((p) => p.distanceKm <= radiusKm)
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, limit)
}
