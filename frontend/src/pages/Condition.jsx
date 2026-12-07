import { Link } from 'react-router'
import { fetchPlace } from '../data/api.js'
import { useCatalogue } from '../data/CatalogueContext.jsx'
import useLoad from '../data/useLoad.js'
import { CONDITION_ITEMS, latestObservation, observationDetail } from '../lib/places.js'
import useTitle from '../lib/useTitle.js'
import VisitMark from '../components/VisitMark.jsx'
import styles from './Document.module.css'

export default function Condition() {
  useTitle('Condition')
  const catalogue = useCatalogue()
  const visitedIds = catalogue.places.filter((p) => p.teamVisited).map((p) => p.id)
  // Observations live on the full record; only visited places can have them.
  const { data: places, error } = useLoad(
    (signal) => Promise.all(visitedIds.map((id) => fetchPlace(id, signal))),
    catalogue.ready ? `${catalogue.source}|${visitedIds.join()}` : null,
  )
  const others = catalogue.places.length - visitedIds.length
  return (
    <div className={styles.page}>
      <article className={styles.sheet}>
        <h1>What state are the places in?</h1>
        <p>This record holds only what our team has observed on its field visits, place by place.</p>
        {error && <p role="alert">The condition record could not be loaded: {error.message}.</p>}
        {!places && !error && <p role="status">Loading the condition record…</p>}
        {places && <div className={styles.records}>
          <table aria-label="Condition record by place">
            <thead>
              <tr>
                <th scope="col">Place</th>
                <th scope="col">Team visit</th>
                <th scope="col">Observations</th>
              </tr>
            </thead>
            <tbody>
              {places.map((place) => (
                <tr key={place.id}>
                  <th scope="row"><Link to={`/places/${place.id}`}>{place.name}</Link></th>
                  <td data-label="Team visit"><VisitMark place={place} /></td>
                  <td data-label="Observations">
                    {CONDITION_ITEMS.map((item) => latestObservation(place, item)).filter(Boolean).map((found) => (
                      <p key={found.id}><strong>{found.item}:</strong> {found.note}<small className={styles.detail}>{observationDetail(found)}</small></p>
                    ))}
                    {place.condition.observations.length === 0 && 'Photographs and GPS stamp on the place page.'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>}
        {places && others > 0 && (
          <p className={styles.note}>Field visits so far cover {places.length} of {places.length + others} places. <Link to="/places">Browse all places</Link>.</p>
        )}
        <h2>What each item covers</h2>
        <dl>
          <dt>Cleanliness</dt><dd>Litter, waste bins and general upkeep of the grounds.</dd>
          <dt>Maintenance</dt><dd>Damage, repairs and the state of the structures.</dd>
          <dt>Visitor facilities</dt><dd>Toilets, drinking water, signs and parking.</dd>
          <dt>Problems seen</dt><dd>Anything that threatens the place or spoils a visit.</dd>
        </dl>
      </article>
    </div>
  )
}
