import { useEffect, useMemo, useRef } from 'react'
import { Link, useSearchParams } from 'react-router'
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet'
import { divIcon, latLngBounds } from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useCatalogue } from '../data/CatalogueContext.jsx'
import { directionsUrl, districtName, isVisited, plural, thumbUrl } from '../lib/places.js'
import useTitle from '../lib/useTitle.js'
import Chips from '../components/Chips.jsx'
import styles from './MapPage.module.css'

const icons = {}
const pin = (visited, selected) =>
  (icons[`${visited}${selected}`] ??= divIcon({
    className: `${styles.pin} ${selected ? styles.selected : ''}`,
    html: `<svg viewBox="0 0 32 32"><circle class="outer" cx="16" cy="16" r="13"/>${visited ? '<circle class="inner" cx="16" cy="16" r="5"/>' : ''}</svg>`,
    iconSize: selected ? [34, 34] : [26, 26],
    iconAnchor: selected ? [17, 17] : [13, 13],
    popupAnchor: [0, -14],
  }))

// Moves the view to the chosen place and opens its popup.
function Focus({ place, markers }) {
  const map = useMap()
  useEffect(() => {
    if (!place) return
    map.setView([place.coordinates.lat, place.coordinates.lon], 13)
    markers.current[place.id]?.openPopup()
  }, [map, markers, place])
  return null
}

// Fits the view to the places shown when the selection is cleared or the filter changes.
function Fit({ active, bounds, signature }) {
  const map = useMap()
  const first = useRef(true)
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    if (active && bounds.isValid()) map.fitBounds(bounds, { padding: [50, 50] })
    // bounds follows signature, which names the places shown.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, map, signature])
  return null
}

export default function MapPage() {
  useTitle('Map')
  const { places, categories, ready } = useCatalogue()
  const [params, setParams] = useSearchParams()
  const category = params.get('category') ?? ''
  const shown = useMemo(() => places.filter((p) => !category || p.categoryId === category), [places, category])
  const selected = places.find((p) => p.id === params.get('place'))
  const markers = useRef({})
  const signature = shown.map((p) => p.id).join()
  const bounds = useMemo(() => latLngBounds(shown.map((p) => [p.coordinates.lat, p.coordinates.lon])), [signature]) // eslint-disable-line react-hooks/exhaustive-deps

  const set = (changes) => {
    const next = new URLSearchParams(params)
    for (const [key, value] of Object.entries(changes)) value ? next.set(key, value) : next.delete(key)
    setParams(next, { replace: true })
  }

  if (!ready) return <p className="status" role="status">Loading the map…</p>

  return (
    <div className={styles.layout}>
      <section className={styles.list}>
        <div className={styles.listHead}>
        <h1>Map</h1>
        <p>{plural(shown.length, 'place')}. Choose one to move the map to it.</p>
        <div className={styles.filter}>
          <Chips
            legend="Show"
            allLabel="Every kind"
            options={categories.filter((c) => c.placeCount > 0).sort((a, b) => b.placeCount - a.placeCount).map((c) => ({ id: c.id, label: c.plural, count: c.placeCount }))}
            value={category}
            onChange={(value) => set({ category: value, place: '' })}
            visible={5}
          />
        </div>
        </div>
        {selected && (
          <button type="button" className={`button ${styles.reset}`} onClick={() => { markers.current[selected.id]?.closePopup(); set({ place: '' }) }}>
            Show all places
          </button>
        )}
        <ul>
          {shown.map((place) => (
            <li key={place.id}>
              <button type="button" aria-pressed={selected?.id === place.id} onClick={() => set({ place: place.id })}>
                {place.image ? <img className={styles.thumb} src={thumbUrl(place.image.file, 250)} alt="" loading="lazy" /> : <span className={styles.thumb} />}
                <span>
                  <strong>{place.name}</strong>
                  <small>{place.type} · {districtName(place)}</small>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <MapContainer className={styles.map} bounds={bounds} boundsOptions={{ padding: [50, 50] }} scrollWheelZoom={false}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {shown.map((place) => (
          <Marker
            key={place.id}
            position={[place.coordinates.lat, place.coordinates.lon]}
            icon={pin(isVisited(place), selected?.id === place.id)}
            title={place.name}
            alt={place.name}
            eventHandlers={{ click: () => set({ place: place.id }) }}
            ref={(marker) => { markers.current[place.id] = marker }}
          >
            <Popup>
              <div className={styles.popup}>
                {place.image && <img src={thumbUrl(place.image.file, 500)} alt="" />}
                <strong>{place.name}</strong>
                <span>{place.type} · {place.district}</span>
                <Link to={`/places/${place.id}`}>Read about this place</Link>
                <a href={directionsUrl(place.coordinates)} target="_blank" rel="noreferrer">Get directions</a>
                {place.image && <small>Photo: {place.image.author}, {place.image.licence}</small>}
              </div>
            </Popup>
          </Marker>
        ))}
        <Focus place={selected} markers={markers} />
        <Fit active={!selected} bounds={bounds} signature={signature} />
      </MapContainer>
    </div>
  )
}
