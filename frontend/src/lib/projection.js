import outline from '../data/karnataka-outline.json'

// A simple equirectangular projection of the state boundary, scaled into a fixed box.
export const WIDTH = 300
export const HEIGHT = 400
const PAD = 10
const LON_SCALE = Math.cos((15 * Math.PI) / 180)

const geo = outline.karnataka
const rings = geo.type === 'Polygon' ? [geo.coordinates[0]] : geo.coordinates.map((polygon) => polygon[0])
const ring = rings.reduce((a, b) => (b.length > a.length ? b : a))
const xs = ring.map(([lon]) => lon * LON_SCALE)
const ys = ring.map(([, lat]) => lat)
const minX = Math.min(...xs)
const maxX = Math.max(...xs)
const minY = Math.min(...ys)
const maxY = Math.max(...ys)
const scale = Math.min((WIDTH - 2 * PAD) / (maxX - minX), (HEIGHT - 2 * PAD) / (maxY - minY))
const offsetX = (WIDTH - (maxX - minX) * scale) / 2
const offsetY = (HEIGHT - (maxY - minY) * scale) / 2

export const project = (lat, lon) => [offsetX + (lon * LON_SCALE - minX) * scale, offsetY + (maxY - lat) * scale]
export const OUTLINE = `M${ring.map(([lon, lat]) => project(lat, lon).map((n) => n.toFixed(1)).join(' ')).join('L')}Z`
