import { useParams } from 'react-router'
import { useCatalogue } from '../data/CatalogueContext.jsx'
import { plural, thumbUrl } from '../lib/places.js'
import useTitle from '../lib/useTitle.js'
import Breadcrumbs from '../components/Breadcrumbs.jsx'
import PlaceGrid from '../components/PlaceGrid.jsx'
import NotFound from './NotFound.jsx'
import styles from './Browse.module.css'

export default function District() {
  const { id } = useParams()
  const { districtById, places, ready } = useCatalogue()
  const district = districtById[id]
  useTitle(district ? `${district.name} district` : ready ? 'District not found' : 'Loading')
  if (!ready) return <div className={styles.heroPlaceholder} role="status"><span className="visuallyHidden">Loading this district…</span></div>
  if (!district || district.placeCount === 0) return <NotFound />

  const here = places.filter((p) => p.districtId === id).sort((a, b) => b.featured - a.featured || b.unesco - a.unesco || a.name.localeCompare(b.name))
  const cover = here.find((p) => p.image)
  const kinds = [...new Set(here.map((p) => p.type))]

  return (
    <>
      <section className={`${styles.hero} onDark`}>
        {cover && <img className={styles.heroImage} src={thumbUrl(cover.image.file, 1280)} srcSet={cover.image.file.startsWith('https://') ? `${thumbUrl(cover.image.file, 960)} 960w, ${thumbUrl(cover.image.file, 1280)} 1280w, ${thumbUrl(cover.image.file, 1920)} 1920w` : undefined} sizes="100vw" alt="" fetchPriority="high" />}
        <div className={`wrap ${styles.heroBody}`}>
          <div>
            <Breadcrumbs trail={[['/districts', 'Districts'], [null, district.name]]} />
            <p className="kicker" lang="kn">{district.nameKn}</p>
            <h1>{district.name}</h1>
          </div>
          <div className={`glass ${styles.heroCard}`}>
            <p className={styles.heroCardTitle}>{plural(here.length, 'place')}</p>
            <p>{kinds.slice(0, 4).join(', ')}{kinds.length > 4 ? ' and more' : ''}</p>
            <p className={styles.heroCardSmall}>{district.division.name} division · Headquarters {district.headquarters}{district.note ? `. ${district.note}` : ''}</p>
            {cover && <p className={styles.heroCardSmall}>Photo: {cover.name}, {cover.image.author}, {cover.image.licence}</p>}
          </div>
        </div>
      </section>
      <section className={`wrap ${styles.listing}`} aria-label={`Places in ${district.name}`}>
        <PlaceGrid places={here} columns={3} headingLevel="h2" label={`Places in ${district.name}`} />
      </section>
    </>
  )
}
