import { isVisited, visitText } from '../lib/places.js'
import styles from './VisitMark.module.css'

// Filled diamond: the team visited. Hollow diamond: no visit. The words carry the same meaning.
export default function VisitMark({ place }) {
  return (
    <span className={styles.mark}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M8 1L15 8L8 15L1 8Z" />
        {isVisited(place) && <path className={styles.fill} d="M8 4.5L11.5 8L8 11.5L4.5 8Z" />}
      </svg>
      {visitText(place)}
    </span>
  )
}
