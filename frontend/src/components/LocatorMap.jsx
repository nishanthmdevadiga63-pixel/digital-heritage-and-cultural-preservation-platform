import { HEIGHT, OUTLINE, WIDTH, project } from '../lib/projection.js'

export default function LocatorMap({ place }) {
  const [x, y] = project(place.coordinates.lat, place.coordinates.lon)
  return (
    <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={`Position of ${place.name} within Karnataka`}>
      <path d={OUTLINE} fill="#fff" stroke="#c9c5bb" strokeWidth="1.2" strokeLinejoin="round" />
      <circle cx={x} cy={y} r="14" fill="var(--laterite)" fillOpacity="0.16" />
      <circle cx={x} cy={y} r="5" fill="var(--laterite)" />
    </svg>
  )
}
