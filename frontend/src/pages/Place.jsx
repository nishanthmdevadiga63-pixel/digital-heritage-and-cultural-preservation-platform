import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { fetchPlace, placesNear } from '../data/api.js'
import { useCatalogue } from '../data/CatalogueContext.jsx'
import useLoad from '../data/useLoad.js'
import { track } from '../data/AuthContext.jsx'
import {
  CONDITION_ITEMS, PROTECTION, directionsUrl, distanceKm, formatCoords, formatDate, imageUrl, latestObservation,
  observationDetail, thumbUrl,
} from '../lib/places.js'
import useTitle from '../lib/useTitle.js'
import LocatorMap from '../components/LocatorMap.jsx'
import Gallery from '../components/Gallery.jsx'
import Credit from '../components/Credit.jsx'
import Breadcrumbs from '../components/Breadcrumbs.jsx'
import Carousel from '../components/Carousel.jsx'
import PlaceCard from '../components/PlaceCard.jsx'
import NotFound from './NotFound.jsx'
import styles from './Place.module.css'

const SECTIONS = [
  ['story', 'Story'],
  ['architecture', 'Architecture'],
  ['culture', 'Culture'],
  ['condition', 'Condition'],
  ['photos', 'Photographs'],
  ['visit', 'Visiting'],
  ['sources', 'Sources'],
]
const NEARBY_KM = 60

// Tracks which section is being read so the tabs can mark it.
function useActiveSection(key, sections) {
  const [active, setActive] = useState(sections[0]?.[0])
  useEffect(() => {
    if (!key) return undefined
    setActive(sections[0]?.[0])
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((entry) => entry.isIntersecting && setActive(entry.target.id)),
      { rootMargin: '-30% 0px -60% 0px' },
    )
    sections.forEach(([id]) => {
      const node = document.getElementById(id)
      if (node) observer.observe(node)
    })
    return () => observer.disconnect()
    // sections follows key: both change only when another place opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
  return active
}

/** A short loop: from this place to its nearest neighbour, then the next nearest unvisited, three stops. */
function dayTrip(start, candidates) {
  const route = []
  let from = start.coordinates
  const left = [...candidates]
  while (route.length < 3 && left.length) {
    left.sort((a, b) => distanceKm(from, a.coordinates) - distanceKm(from, b.coordinates))
    const next = left.shift()
    route.push({ place: next, leg: Math.round(distanceKm(from, next.coordinates)) })
    from = next.coordinates
  }
  return route
}

const big = (file) => (file.startsWith('https://') ? thumbUrl(file, 1280) : imageUrl(file))
const bigSet = (file) => (file.startsWith('https://') ? `${thumbUrl(file, 960)} 960w, ${thumbUrl(file, 1280)} 1280w, ${thumbUrl(file, 1920)} 1920w` : undefined)

export default function Place() {
  const { id } = useParams()
  useEffect(() => {
    if (id) track(`/api/track/places/${encodeURIComponent(id)}`)
  }, [id])
  const { places, placeById, ready } = useCatalogue()
  const short = placeById[id]
  const { data: place, error, loading } = useLoad((signal) => fetchPlace(id, signal), id)
  const nearbyAll = place ? placesNear(places, place.coordinates, { radiusKm: NEARBY_KM, limit: 8, exclude: place.id }) : []
  const has = {
    story: Boolean(place?.summary || place?.history.length),
    architecture: Boolean(place?.architecture),
    culture: Boolean(place?.culture.length || place?.environment),
    condition: Boolean(place?.teamVisit || place?.condition.observations.length),
    photos: (place?.images.length ?? 0) > 1,
    visit: true,
    sources: true,
  }
  const sections = SECTIONS.filter(([key]) => has[key])
  const active = useActiveSection(place?.id, sections)
  useTitle(place?.name ?? short?.name ?? (loading ? 'Loading' : 'Place not found'))

  if (error?.status === 404 || (error && ready && !short)) return <NotFound />
  if (error) {
    return (
      <div className="status" role="alert">
        <h1>{short?.name ?? 'This place'} could not be loaded</h1>
        <p>{error.message}. Check your connection and reload the page.</p>
      </div>
    )
  }
  if (!place) return <div className={styles.heroPlaceholder} role="status"><span className="visuallyHidden">Loading {short?.name ?? 'this place'}…</span></div>

  const visit = place.teamVisit
  const observations = place.condition.observations
  const trip = dayTrip(place, nearbyAll.slice(0, 6))
  const lead = place.images[0]
  const facts = [
    place.type,
    place.periodLabel,
    place.dynasties[0]?.name,
    place.protection === 'UNESCO_WORLD_HERITAGE' ? 'UNESCO World Heritage' : place.protection === 'ASI_NATIONAL' ? 'ASI protected' : place.protection === 'STATE_PROTECTED' ? 'State protected' : null,
  ].filter(Boolean)
  const position = places.findIndex((p) => p.id === place.id)
  const next = position >= 0 ? places[(position + 1) % places.length] : null

  return (
    <>
      <section className={`${styles.hero} onDark`}>
        <img className={styles.heroImage} src={big(lead.file)} srcSet={bigSet(lead.file)} sizes="100vw" alt={lead.caption ? `${place.name}: ${lead.caption}` : place.name} fetchPriority="high" />
        <div className={`wrap ${styles.heroBody}`}>
          <div className={styles.heroText}>
            <Breadcrumbs trail={[['/places', 'Places'], [`/districts/${place.districtId}`, place.district], [null, place.name]]} />
            {place.nameKn && <p className="kicker" lang="kn">{place.nameKn}</p>}
            <h1>{place.name}</h1>
            <ul className={styles.facts} aria-label="At a glance">
              {facts.map((fact) => <li key={fact}>{fact}</li>)}
            </ul>
          </div>
          <div className={`glass ${styles.heroCard}`}>
            <p className={styles.heroCardTitle}>{place.district} district</p>
            <p className={styles.heroCardText}>{place.town ? `Near ${place.town}. ` : ''}{formatCoords(place.coordinates)}</p>
            <div className={styles.heroCardRow}>
              <a className="buttonLight" href={directionsUrl(place.coordinates)} target="_blank" rel="noreferrer">Get directions</a>
              <Link className="buttonGhost" to={`/map?place=${place.id}`}>On the map</Link>
            </div>
            <p className={styles.credit}><Credit image={lead} /></p>
          </div>
        </div>
      </section>

      <nav className={styles.tabs} aria-label="On this page">
        <div className="wrap">
          {sections.map(([key, label]) => (
            <a key={key} href={`#${key}`} aria-current={active === key ? 'location' : undefined}>
              {key === 'culture' && !place.culture.length ? 'Surroundings' : label}
            </a>
          ))}
        </div>
      </nav>

      <div className={`wrap ${styles.layout}`}>
        <article className={styles.article}>
          <section id="story">
            <p className={styles.summary}>{place.summary}</p>
            {place.history.length > 0 && (
              <>
                <h2>Through the years</h2>
                <ol className={styles.timeline}>
                  {place.history.map((entry, n) => (
                    <li key={`${n}-${entry.when}`}><span>{entry.when}</span><p>{entry.text}</p></li>
                  ))}
                </ol>
              </>
            )}
          </section>

          {has.architecture && (
            <section id="architecture">
              <h2>Architecture</h2>
              {place.architecture.split(/\n\n+/).map((text) => <p key={text}>{text}</p>)}
            </section>
          )}

          {has.culture && (
            <section id="culture">
              <h2>{place.culture.length ? 'Culture' : 'Surroundings'}</h2>
              {place.culture.map((text) => <p key={text}>{text}</p>)}
              {place.environment && <>{place.culture.length > 0 && <h3>Natural surroundings</h3>}<p>{place.environment}</p></>}
            </section>
          )}

          {has.condition && (
            <section id="condition">
              <h2>Present condition</h2>
              {visit && <p>Our team visited on {formatDate(visit.date, 'long')}.</p>}
              {observations.length > 0 && (
                <dl className={styles.observations}>
                  {CONDITION_ITEMS.map((item) => latestObservation(place, item)).filter(Boolean).map((found) => (
                    <div key={found.id}>
                      <dt>{found.item}</dt>
                      <dd>{found.note}</dd>
                      <dd className={styles.small}>{observationDetail(found)}</dd>
                    </div>
                  ))}
                </dl>
              )}
              {visit && (
                <p className={styles.small}>Field visit {formatDate(visit.date, 'long')}{visit.time ? ` at ${visit.time}` : ''}. GPS stamp: {formatCoords(visit)}.</p>
              )}
            </section>
          )}

          {has.photos && (
            <section id="photos">
              <h2>Photographs</h2>
              <Gallery key={place.id} place={place} />
            </section>
          )}

          <section id="visit">
            <h2>Visiting</h2>
            <div className={styles.visitCard}>
              {place.visit.hours && <p className={styles.hours}><strong>Open</strong> {place.visit.hours}</p>}
              <p>{place.visit.note}</p>
              <p className={styles.small}>
                {place.visit.verified
                  ? 'From the official source listed under Sources. Hours and fees can change; check before you travel.'
                  : /official source/i.test(place.visit.note) ? null : 'Not confirmed with an official source.'}
              </p>
              <div className={styles.visitActions}>
                <a className="button" href={directionsUrl(place.coordinates)} target="_blank" rel="noreferrer">Get directions</a>
                <Link className="buttonGhost" to={`/map?place=${place.id}`}>See it on the map</Link>
              </div>
            </div>
            {trip.length >= 2 && (
              <div className={styles.trip}>
                <h3>A day trip from here</h3>
                <ol>
                  <li><strong>{place.name}</strong><span>Start</span></li>
                  {trip.map(({ place: stop, leg }) => (
                    <li key={stop.id}><Link to={`/places/${stop.id}`}>{stop.name}</Link><span>{leg} km further</span></li>
                  ))}
                </ol>
                <p className={styles.small}>Each stop is the nearest place not yet on the route. Road distances are longer.</p>
              </div>
            )}
          </section>

          <section id="sources" className={styles.sources}>
            <h2>Sources</h2>
            <ul>
              {place.sources.map((source) => (
                <li key={source.url + source.title}>
                  <a href={source.revisionId && source.url.includes('/wiki/') ? `${source.url.replace('/wiki/', '/w/index.php?title=')}&oldid=${source.revisionId}` : source.url} target="_blank" rel="noreferrer">{source.title}</a>
                  {source.licence && `, ${source.licence}`}. Read on {formatDate(source.accessed)}.
                </li>
              ))}
            </ul>
            {place.districtConflict && <p className={styles.small}>District to be confirmed. {place.districtConflict}</p>}
            <p className={styles.small}>Text is quoted from the sources above and is awaiting checks against official records.</p>
          </section>
        </article>

        <aside className={styles.aside} aria-label="Location">
          <div className={styles.locator}>
            <LocatorMap place={place} />
            <p className={styles.asideTitle}>{place.district} district {place.districtKn && <span lang="kn">{place.districtKn}</span>}</p>
            {place.division && <p className={styles.small}>{place.division} division</p>}
            <dl className={styles.asideFacts}>
              {place.dynasties.length > 0 && <div><dt>Built or ruled by</dt><dd>{place.dynasties.map((d, n) => <span key={d.id}>{n > 0 && ', '}<Link to={`/dynasties/${d.id}`}>{d.name}</Link></span>)}</dd></div>}
              {place.periodLabel && <div><dt>Earliest date in sources</dt><dd>{place.periodLabel}{place.era && ` · ${place.era}`}</dd></div>}
              {place.protection !== 'NOT_STATED' && <div><dt>Protection</dt><dd>{PROTECTION[place.protection]}</dd></div>}
            </dl>
            <a className="button" href={directionsUrl(place.coordinates)} target="_blank" rel="noreferrer">Get directions</a>
          </div>
        </aside>
      </div>

      {nearbyAll.length > 0 && (
        <Carousel title="Nearby" intro={`Other places within ${NEARBY_KM} km, in a straight line.`}>
          {nearbyAll.map((p) => <li key={p.id}><PlaceCard place={p} showDistance /></li>)}
        </Carousel>
      )}

      {next && next.image && (
        <section className={`wrap ${styles.nextWrap}`}>
          <Link className={`${styles.next} onDark`} to={`/places/${next.id}`}>
            <img src={thumbUrl(next.image.file, 1280)} alt="" loading="lazy" />
            <span><span className="kicker">Next place</span><span className={styles.nextTitle}>{next.name}</span></span>
          </Link>
        </section>
      )}
    </>
  )
}
