// Photos are either files shipped with the website or full https addresses.
export const imageUrl = (file) => (file.startsWith('https://') ? file : `/images/${file}`)

// A smaller copy for cards. Wikimedia serves fixed widths; local files are already small.
export const thumbUrl = (file, width = 640) =>
  file.startsWith('https://upload.wikimedia.org/') || file.startsWith('https://thumb.wikimedia.org/')
    ? file.replace(/\/(\d+)px-([^/]+)$/, `/${width}px-$2`)
    : imageUrl(file)

// Observations arrive newest first, so the first match is the latest one.
export const latestObservation = (place, item) => place.condition.observations.find((o) => o.item === item)

export const formatDate = (iso, month = 'short') =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month, year: 'numeric' })

export const formatYear = (year) => (year == null ? '' : year < 0 ? `${-year} BCE` : `${year}`)

// Works for both the short and the full form of a place.
export const isVisited = (place) => Boolean(place.teamVisit ?? place.teamVisited)

export const visitText = (place) =>
  place.teamVisit
    ? `Visited ${formatDate(place.teamVisit.date)}${place.condition?.observations.length ? '' : ', notes pending'}`
    : place.teamVisited
      ? 'Visited by our team'
      : 'No team visit recorded'

// The sourced district. Disagreements between sources are listed with the sources, not in names.
export const districtName = (place) => place.district

export const formatCoords = ({ lat, lon }) => `${lat.toFixed(4)}° N, ${lon.toFixed(4)}° E`

export const directionsUrl = ({ lat, lon }) => `https://www.google.com/maps/dir/?api=1&destination=${lat},${lon}`

export const PROTECTION = {
  UNESCO_WORLD_HERITAGE: 'UNESCO World Heritage Site',
  ASI_NATIONAL: 'Protected by the Archaeological Survey of India',
  STATE_PROTECTED: 'Protected by the State',
  NOT_STATED: 'Protection not stated in sources',
}

export function distanceKm(a, b) {
  const rad = Math.PI / 180
  const dLat = (b.lat - a.lat) * rad
  const dLon = (b.lon - a.lon) * rad
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2
  return 2 * 6371 * Math.asin(Math.sqrt(h))
}

const text = (place) =>
  [place.name, place.nameKn, place.district, place.districtKn, place.type, place.summary, ...place.dynasties.map((d) => d.name)]
    .join(' ')
    .toLowerCase()

/** Mirrors the server's filters, for the saved copy. */
export function filterPlaces(places, { q = '', district = '', category = '', dynasty = '', era = '', unesco, visited }) {
  const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean)
  return places.filter(
    (place) =>
      (!district || place.districtId === district) &&
      (!category || place.categoryId === category) &&
      (!era || place.eraId === era) &&
      (!dynasty || place.dynasties.some((d) => d.id === dynasty)) &&
      (!unesco || place.unesco) &&
      (!visited || place.teamVisited) &&
      (!words.length || words.every((word) => text(place).includes(word))),
  )
}

const byName = (a, b) => a.name.localeCompare(b.name)
const ORDERS = {
  curated: (a, b) => b.featured - a.featured || byName(a, b),
  name: byName,
  oldest: (a, b) => (a.builtFrom ?? Infinity) - (b.builtFrom ?? Infinity) || byName(a, b),
  newest: (a, b) => (b.builtFrom ?? -Infinity) - (a.builtFrom ?? -Infinity) || byName(a, b),
  district: (a, b) => a.district.localeCompare(b.district) || byName(a, b),
}

export function sortPlaces(places, sort, q) {
  if ((!sort || sort === 'relevance') && q) {
    const needle = q.trim().toLowerCase()
    return [...places].sort((a, b) => b.name.toLowerCase().includes(needle) - a.name.toLowerCase().includes(needle) || byName(a, b))
  }
  return [...places].sort(ORDERS[sort] ?? ORDERS.curated)
}

export const observationDetail = (o) =>
  `${o.rating ? `Rated ${o.rating} of 5. ` : ''}Observed ${formatDate(o.observedOn)} by ${o.observer}.`

export const CONDITION_ITEMS = ['Cleanliness', 'Maintenance', 'Visitor facilities', 'Problems seen']

export const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
