import { useParams } from 'react-router'
import { useCatalogue } from '../data/CatalogueContext.jsx'
import { plural, thumbUrl } from '../lib/places.js'
import useTitle from '../lib/useTitle.js'
import Breadcrumbs from '../components/Breadcrumbs.jsx'
import PlaceGrid from '../components/PlaceGrid.jsx'
import NotFound from './NotFound.jsx'
import styles from './Browse.module.css'

export default function Dynasty() {
  const { id } = useParams()
  const { dynastyById, places, ready } = useCatalogue()
  const dynasty = dynastyById[id]
  useTitle(dynasty?.name ?? (ready ? 'Dynasty not found' : 'Loading'))
  if (!ready) return <div className={styles.heroPlaceholder} role="status"><span className="visuallyHidden">Loading this dynasty…</span></div>
  if (!dynasty || dynasty.placeCount === 0) return <NotFound />

  const theirs = places
    .filter((p) => p.dynasties.some((d) => d.id === id))
    .sort((a, b) => (a.builtFrom ?? Infinity) - (b.builtFrom ?? Infinity) || a.name.localeCompare(b.name))
  const cover = theirs.find((p) => p.image && (p.unesco || p.featured)) ?? theirs.find((p) => p.image)

  return (
    <>
      <section className={`${styles.hero} onDark`}>
        {cover && <img className={styles.heroImage} src={thumbUrl(cover.image.file, 1280)} srcSet={cover.image.file.startsWith('https://') ? `${thumbUrl(cover.image.file, 960)} 960w, ${thumbUrl(cover.image.file, 1280)} 1280w, ${thumbUrl(cover.image.file, 1920)} 1920w` : undefined} sizes="100vw" alt="" fetchPriority="high" />}
        <div className={`wrap ${styles.heroBody}`}>
          <div>
            <Breadcrumbs trail={[['/dynasties', 'Dynasties'], [null, dynasty.name]]} />
            {dynasty.nameKn && <p className="kicker" lang="kn">{dynasty.nameKn}</p>}
            <h1>{dynasty.name}</h1>
            <p className={styles.heroLine}>{dynasty.summary}</p>
          </div>
          <div className={`glass ${styles.heroCard}`}>
            <p className={styles.heroCardTitle}>{dynasty.periodLabel}</p>
            <p>{dynasty.capital ? `Capital: ${dynasty.capital}` : ''}</p>
            <p>{plural(theirs.length, 'place')} in this collection</p>
            <p className={styles.heroCardSmall}>Source: <a href={dynasty.sourceUrl} target="_blank" rel="noreferrer">Wikipedia</a>, CC BY-SA 4.0{cover ? `. Photo: ${cover.name}, ${cover.image.author}, ${cover.image.licence}` : ''}</p>
          </div>
        </div>
      </section>
      <section className={`wrap ${styles.listing}`} aria-label={`Places linked to the ${dynasty.name}`}>
        <PlaceGrid places={theirs} columns={3} headingLevel="h2" label={`Places linked to the ${dynasty.name}`} />
      </section>
    </>
  )
}
