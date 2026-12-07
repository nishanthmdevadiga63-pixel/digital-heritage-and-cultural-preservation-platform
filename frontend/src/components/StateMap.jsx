import { Link } from 'react-router'
import { HEIGHT, OUTLINE, WIDTH, project } from '../lib/projection.js'
import styles from './StateMap.module.css'

/**
 * The state outline with linked marks. Each mark: { id, lat, lon, label, to, size, active }.
 * Marks are real links, so the map works with a keyboard and a screen reader.
 */
export default function StateMap({ marks, label, tone = 'light', highlight }) {
  return (
    <svg className={`${styles.map} ${styles[tone]}`} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="group" aria-label={label}>
      <path className={styles.land} d={OUTLINE} />
      {marks.map((mark) => {
        const [x, y] = project(mark.lat, mark.lon)
        const r = mark.size ?? 4
        const on = highlight === mark.id || mark.active
        return (
          <Link key={mark.id} to={mark.to} className={on ? styles.on : undefined} aria-label={mark.label}>
            <title>{mark.label}</title>
            <circle className={styles.halo} cx={x} cy={y} r={r + 5} />
            <circle className={styles.dot} cx={x} cy={y} r={r} />
          </Link>
        )
      })}
    </svg>
  )
}
