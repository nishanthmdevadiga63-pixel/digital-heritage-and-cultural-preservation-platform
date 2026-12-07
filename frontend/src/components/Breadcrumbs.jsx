import { Link } from 'react-router'
import styles from './Breadcrumbs.module.css'

/** trail: [[to, label], ..., [null, current label]] */
export default function Breadcrumbs({ trail }) {
  return (
    <nav className={styles.crumbs} aria-label="You are here">
      <ol>
        {trail.map(([to, label], n) => (
          <li key={`${n}-${label}`}>
            {to ? <Link to={to}>{label}</Link> : <span aria-current="page">{label}</span>}
          </li>
        ))}
      </ol>
    </nav>
  )
}
