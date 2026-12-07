import PlaceCard from './PlaceCard.jsx'
import styles from './PlaceGrid.module.css'

export default function PlaceGrid({ places, columns = 3, variant = 'tile', headingLevel, showDistance, label }) {
  return (
    <ul className={styles.grid} style={{ '--columns': columns }} aria-label={label}>
      {places.map((place) => (
        <li key={place.id}>
          <PlaceCard place={place} variant={variant} headingLevel={headingLevel} showDistance={showDistance} />
        </li>
      ))}
    </ul>
  )
}
