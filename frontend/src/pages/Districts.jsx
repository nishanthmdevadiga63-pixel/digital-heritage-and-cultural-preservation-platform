import { Link } from 'react-router'
import { useCatalogue } from '../data/CatalogueContext.jsx'
import { plural, thumbUrl } from '../lib/places.js'
import useTitle from '../lib/useTitle.js'
import StateMap from '../components/StateMap.jsx'
import styles from './Browse.module.css'

export default function Districts() {
  useTitle('Districts')
  const { districts, places, ready } = useCatalogue()
  if (!ready) return <p className="status" role="status">Loading districts…</p>

  const used = districts.filter((d) => d.placeCount > 0)
  // Each district is shown by the photograph of its best-known place.
  const cover = (id) => places.find((p) => p.districtId === id && p.image && (p.unesco || p.featured)) ?? places.find((p) => p.districtId === id && p.image)
  const divisions = Object.values(
    used.reduce((all, d) => {
      all[d.division.id] ??= { ...d.division, districts: [] }
      all[d.division.id].districts.push(d)
      return all
    }, {}),
  )
  const marks = used.filter((d) => d.centreLat).map((d) => ({ id: d.id, lat: d.centreLat, lon: d.centreLon, to: `/districts/${d.id}`, label: `${d.name}: ${plural(d.placeCount, 'place')}`, size: 3 + Math.sqrt(d.placeCount) * 1.5 }))

  return (
    <div className={styles.page}>
      <header className={`wrap ${styles.intro}`}>
        <div>
          <p className="kicker" lang="kn">ಜಿಲ್ಲೆಗಳು</p>
          <h1>Districts</h1>
          <p>Places in {used.length} districts across Karnataka&rsquo;s four divisions.</p>
        </div>
        <div className={styles.introMap}><StateMap marks={marks} label="Districts with recorded places" /></div>
      </header>
      {divisions.map((division) => (
        <section key={division.id} className={`wrap ${styles.group}`} aria-labelledby={`division-${division.id}`}>
          <div className="sectionHead">
            <h2 id={`division-${division.id}`}>{division.name} division <span lang="kn" className={styles.kn}>{division.nameKn}</span></h2>
            <p>{plural(division.districts.length, 'district')}</p>
          </div>
          <ul className={styles.cards}>
            {division.districts.map((d) => {
              const place = cover(d.id)
              return (
                <li key={d.id}>
                  <Link className={styles.card} to={`/districts/${d.id}`}>
                    {place && <img src={thumbUrl(place.image.file, 960)} alt="" loading="lazy" />}
                    <span className={styles.cardText}>
                      <span lang="kn" className={styles.cardKn}>{d.nameKn}</span>
                      <span className={styles.cardTitle}>{d.name}</span>
                      <span className={styles.cardMeta}>{plural(d.placeCount, 'place')}</span>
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
