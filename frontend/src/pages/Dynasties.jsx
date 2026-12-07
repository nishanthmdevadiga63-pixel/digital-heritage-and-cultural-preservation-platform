import { Link } from 'react-router'
import { useCatalogue } from '../data/CatalogueContext.jsx'
import { formatYear, plural, thumbUrl } from '../lib/places.js'
import useTitle from '../lib/useTitle.js'
import styles from './Dynasties.module.css'

const span = (era) => {
  if (era.startYear == null) return `Before ${formatYear(era.endYear)}`
  if (era.endYear == null) return `Since ${formatYear(era.startYear)}`
  return `${formatYear(era.startYear)} – ${formatYear(era.endYear)}`
}

export default function Dynasties() {
  useTitle('Dynasties')
  const { dynasties: all, eras, places, ready } = useCatalogue()
  if (!ready) return <p className="status" role="status">Loading dynasties…</p>

  // Only dynasties linked to at least one place are shown, oldest first within each age.
  const dynasties = all
    .filter((d) => d.placeCount > 0)
    .sort((a, b) => (a.startYear ?? 9999) - (b.startYear ?? 9999) || a.name.localeCompare(b.name))
  const chapters = eras
    .map((era) => ({ ...era, dynasties: dynasties.filter((d) => d.eraId === era.id) }))
    .filter((era) => era.dynasties.length > 0)
  const unplaced = dynasties.filter((d) => !chapters.some((era) => era.id === d.eraId))
  if (unplaced.length) {
    chapters.push({ id: 'uncertain', name: 'Dates uncertain', description: 'Ruling houses whose dates the sources give too loosely to place in one age.', dynasties: unplaced })
  }

  const cover = (id) =>
    places.find((p) => p.image && p.dynasties.some((d) => d.id === id) && (p.unesco || p.featured))
    ?? places.find((p) => p.image && p.dynasties.some((d) => d.id === id))

  return (
    <div className={styles.page}>
      <header className={`wrap ${styles.intro}`}>
        <p className="kicker" lang="kn">ರಾಜವಂಶಗಳು</p>
        <h1>Dynasties</h1>
        <p>{plural(dynasties.length, 'ruling house')} whose temples, forts and tombs still stand, gathered by the age in which they ruled.</p>
      </header>

      <nav className={styles.jump} aria-label="Jump to an age">
        <ol className="wrap">
          {chapters.map((era, n) => (
            <li key={era.id}>
              <a href={`#age-${era.id}`}>
                <span aria-hidden="true">{String(n + 1).padStart(2, '0')}</span>
                {era.name}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      {chapters.map((era, n) => (
        <section key={era.id} id={`age-${era.id}`} className={`wrap ${styles.chapter}`} aria-labelledby={`age-${era.id}-title`}>
          <div className={styles.chapterHead}>
            <span className={styles.number} aria-hidden="true">{String(n + 1).padStart(2, '0')}</span>
            <h2 id={`age-${era.id}-title`}>{era.name}</h2>
            {era.id !== 'uncertain' && <p className={styles.years}>{span(era)}</p>}
            {era.description && <p className={styles.about}>{era.description}</p>}
            <p className={styles.count}>{plural(era.dynasties.length, 'dynasty', 'dynasties')}</p>
          </div>
          <ul className={styles.cards}>
            {era.dynasties.map((d) => {
              const place = cover(d.id)
              return (
                <li key={d.id}>
                  <Link className={styles.card} to={`/dynasties/${d.id}`}>
                    <span className={styles.photo}>
                      {place && <img src={thumbUrl(place.image.file, 960)} alt="" loading="lazy" />}
                      <span className={styles.places}>{plural(d.placeCount, 'place')}</span>
                    </span>
                    <span className={styles.body}>
                      {d.nameKn && <span className={styles.kn} lang="kn">{d.nameKn}</span>}
                      <span className={styles.name}>{d.name}</span>
                      <span className={styles.meta}>
                        {d.periodLabel}
                        {d.capital && <><br />Capital: {d.capital}</>}
                      </span>
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </div>
  )
}
