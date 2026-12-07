import { useState } from 'react'
import { Link } from 'react-router'
import { placesNear } from '../data/api.js'
import { useCatalogue } from '../data/CatalogueContext.jsx'
import styles from './NearMe.module.css'

const RADIUS_KM = 120

/** Finds the nearest places to the visitor, or to a district they choose. Position is never sent anywhere. */
export default function NearMe({ limit = 5 }) {
  const { places, districts } = useCatalogue()
  const [state, setState] = useState({ status: 'idle', origin: null, label: '' })

  const locate = () => {
    if (!('geolocation' in navigator)) {
      setState({ status: 'error', message: 'This browser cannot share a location. Choose a district instead.' })
      return
    }
    setState({ status: 'locating' })
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => setState({ status: 'done', origin: { lat: coords.latitude, lon: coords.longitude }, label: 'your position' }),
      (error) =>
        setState({
          status: 'error',
          message: error.code === 1 ? 'Location permission was not given. Choose a district instead.' : 'Your position could not be found. Choose a district instead.',
        }),
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 600000 },
    )
  }

  const chooseDistrict = (id) => {
    const district = districts.find((d) => d.id === id)
    if (!district?.centreLat) return setState({ status: 'idle' })
    setState({ status: 'done', origin: { lat: district.centreLat, lon: district.centreLon }, label: `the middle of ${district.name} district` })
  }

  // Until the visitor chooses, show the state capital's surroundings so the panel is never empty.
  const capital = districts.find((d) => d.id === 'bengaluru-urban' && d.centreLat)
  const shown = state.status === 'idle' && capital
    ? { origin: { lat: capital.centreLat, lon: capital.centreLon }, label: 'Bengaluru, until you choose a starting point' }
    : state
  const results = shown.origin && (state.status === 'done' || state.status === 'idle') ? placesNear(places, shown.origin, { radiusKm: RADIUS_KM, limit }) : []

  return (
    <div className={styles.near}>
      <div className={styles.controls}>
        <button type="button" className="button" onClick={locate} disabled={state.status === 'locating'}>
          <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="3" /><circle cx="10" cy="10" r="7" /><path d="M10 0V3M10 17V20M0 10H3M17 10H20" /></svg>
          {state.status === 'locating' ? 'Finding you…' : 'Use my location'}
        </button>
        <label className={styles.select}>
          <span>or start from</span>
          <select defaultValue="" onChange={(event) => chooseDistrict(event.target.value)}>
            <option value="">a district…</option>
            {districts.filter((d) => d.placeCount > 0).map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        </label>
      </div>
      <div role="status" className={styles.result}>
        {state.status === 'error' && <p>{state.message}</p>}
        {state.status === 'done' && results.length === 0 && <p>No place in this list is within {RADIUS_KM} km of {state.label}.</p>}
        {results.length > 0 && (
          <>
            <p>Nearest to {shown.label}:</p>
            <ol>
              {results.map((place) => (
                <li key={place.id}>
                  <Link to={`/places/${place.id}`}>
                    <strong>{place.name}</strong>
                    <span>{place.type} · {place.district}</span>
                  </Link>
                  <span className={styles.km}>{place.distanceKm} km</span>
                </li>
              ))}
            </ol>
          </>
        )}
        <p className={styles.hint}>Straight-line distances. Your position stays in your browser.</p>
      </div>
    </div>
  )
}
