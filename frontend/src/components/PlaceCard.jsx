import { Link } from 'react-router'
import { isVisited, thumbUrl } from '../lib/places.js'
import styles from './PlaceCard.module.css'

const srcSet = (file) =>
  file.startsWith('https://') ? `${thumbUrl(file, 500)} 500w, ${thumbUrl(file, 960)} 960w` : undefined

/**
 * A place as a photograph with its name and one line of detail.
 * variant "tile": photo above, text below. variant "portrait": tall photo with the title laid over it.
 */
export default function PlaceCard({ place, variant = 'tile', headingLevel = 'h3', showDistance = false, sizes }) {
  const Heading = headingLevel
  const detail = [place.type, place.district].filter(Boolean).join(' · ')
  const badges = [place.unesco && 'UNESCO', isVisited(place) && 'Field visit'].filter(Boolean)
  const img = place.image && (
    <img
      src={thumbUrl(place.image.file, 960)}
      srcSet={srcSet(place.image.file)}
      sizes={sizes ?? (variant === 'portrait' ? '(max-width: 700px) 80vw, 25vw' : '(max-width: 700px) 92vw, (max-width: 1100px) 45vw, 30vw')}
      alt=""
      loading="lazy"
      decoding="async"
    />
  )

  if (variant === 'portrait') {
    return (
      <Link className={styles.portrait} to={`/places/${place.id}`}>
        {img}
        {badges.length > 0 && <span className={styles.badges}>{badges.map((b) => <span key={b}>{b}</span>)}</span>}
        <span className={styles.over}>
          {place.nameKn && <span className={styles.kn} lang="kn">{place.nameKn}</span>}
          <Heading className={styles.title}>{place.name}</Heading>
          <span className={styles.detail}>{detail}</span>
        </span>
      </Link>
    )
  }

  return (
    <Link className={styles.tile} to={`/places/${place.id}`}>
      <span className={styles.frame}>
        {img}
        {badges.length > 0 && <span className={styles.badges}>{badges.map((b) => <span key={b}>{b}</span>)}</span>}
      </span>
      <span className={styles.text}>
        <Heading className={styles.title}>{place.name}</Heading>
        <span className={styles.detail}>
          {detail}
          {place.periodLabel && <> · {place.periodLabel}</>}
          {showDistance && place.distanceKm != null && <> · {place.distanceKm} km</>}
        </span>
      </span>
    </Link>
  )
}
