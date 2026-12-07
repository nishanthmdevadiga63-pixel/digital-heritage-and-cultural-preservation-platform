import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useCatalogue } from '../data/CatalogueContext.jsx'
import { plural, thumbUrl } from '../lib/places.js'
import useTitle from '../lib/useTitle.js'
import PlaceCard from '../components/PlaceCard.jsx'
import Carousel from '../components/Carousel.jsx'
import StateMap from '../components/StateMap.jsx'
import NearMe from '../components/NearMe.jsx'
import styles from './Home.module.css'

const SLIDE_MS = 7000
const HERO_KINDS = [
  ['all', 'Highlights'],
  ['temple', 'Temples'],
  ['fort', 'Forts'],
  ['palace', 'Palaces'],
  ['tomb', 'Tombs'],
]
const JOURNEYS = [
  ['hoysala', 'The Hoysala trail'],
  ['badami-chalukya', 'Where temples began'],
  ['vijayanagara', 'The city of victory'],
  ['adil-shahi', 'Domes of the Deccan'],
  ['mysore', 'Palaces of Mysore'],
]

const big = (file) => (file.startsWith('https://') ? thumbUrl(file, window.innerWidth > 1400 ? 1920 : 1280) : thumbUrl(file))
const Arrow = ({ flip }) => <svg viewBox="0 0 20 20" aria-hidden="true"><path d={flip ? 'M12 4L6 10L12 16' : 'M8 4L14 10L8 16'} /></svg>

function Hero({ places }) {
  const [kind, setKind] = useState('all')
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

  const slides = useMemo(() => {
    const withPhoto = places.filter((p) => p.image && (p.image.width ?? 1600) >= 1200)
    const pool = kind === 'all'
      ? withPhoto.filter((p) => p.unesco || p.featured)
      : withPhoto.filter((p) => p.categoryId === kind || (kind === 'fort' && p.categoryId === 'hill-fort'))
    return pool.slice(0, 6)
  }, [places, kind])

  useEffect(() => setIndex(0), [kind])
  useEffect(() => {
    if (paused || reduced || slides.length < 2) return undefined
    const timer = setTimeout(() => setIndex((n) => (n + 1) % slides.length), SLIDE_MS)
    return () => clearTimeout(timer)
  }, [index, paused, reduced, slides.length])

  const current = slides[index]
  const step = (delta) => setIndex((n) => (n + delta + slides.length) % slides.length)

  return (
    <section
      className={`${styles.hero} onDark`}
      aria-label="Featured places"
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className={styles.slides} aria-hidden="true">
        {slides.map((place, n) => (
          <img key={place.id} src={big(place.image.file)} alt="" className={n === index ? styles.on : undefined} fetchPriority={n === 0 ? 'high' : 'low'} />
        ))}
      </div>
      <div className={`wrap ${styles.heroBody}`}>
        <p className="kicker" lang="kn">ಕರ್ನಾಟಕ ಪರಂಪರೆ</p>
        <h1>The stones still tell the story.</h1>
        <p className={styles.lede}>{places.length} temples, forts and palaces across Karnataka, each with its history and the way there.</p>
        <Link className="buttonLight" to="/places">Explore places</Link>
      </div>
      <div className={`wrap ${styles.heroFoot}`}>
        <div className={styles.kinds} role="tablist" aria-label="Show featured">
          {HERO_KINDS.map(([id, label]) => (
            <button key={id} type="button" role="tab" aria-selected={kind === id} onClick={() => setKind(id)}>{label}</button>
          ))}
        </div>
        {current && (
          <div className={`glass ${styles.caption}`} aria-live="polite">
            <p className={styles.captionTitle}>{current.name}</p>
            <p className={styles.captionText}>{[current.periodLabel, current.district].filter(Boolean).join(' · ')}</p>
            <div className={styles.captionRow}>
              <Link className="buttonGhost" to={`/places/${current.id}`}>Read more</Link>
              {slides.length > 1 && (
                <span className={styles.arrows}>
                  <button type="button" className="roundButton" onClick={() => step(-1)} aria-label="Previous place"><Arrow flip /></button>
                  <button type="button" className="roundButton" onClick={() => step(1)} aria-label="Next place"><Arrow /></button>
                </span>
              )}
            </div>
            <p className={styles.credit}>Photo: {current.image.author}, {current.image.licence}</p>
          </div>
        )}
      </div>
    </section>
  )
}

function Journeys({ dynasties, places }) {
  const cards = JOURNEYS.map(([id, title]) => {
    const dynasty = dynasties.find((d) => d.id === id)
    const theirs = places.filter((p) => p.image && p.dynasties.some((d) => d.id === id))
    const lead = theirs.find((p) => p.unesco) ?? theirs.find((p) => p.featured) ?? theirs[0]
    return dynasty && dynasty.placeCount > 0 && lead ? { dynasty, title, lead } : null
  }).filter(Boolean)
  if (!cards.length) return null
  return (
    <section className={`wrap ${styles.journeys}`} aria-labelledby="journeys">
      <div className="sectionHead">
        <div>
          <h2 id="journeys">Journeys through time</h2>
          <p>Follow one ruling house across the state.</p>
        </div>
        <Link to="/dynasties">All dynasties</Link>
      </div>
      <ul className={styles.journeyRow}>
        {cards.map(({ dynasty, title, lead }) => (
          <li key={dynasty.id}>
            <Link className={styles.journey} to={`/dynasties/${dynasty.id}`}>
              <img src={thumbUrl(lead.image.file, 960)} alt="" loading="lazy" />
              <span className={styles.journeyText}>
                <span className={styles.journeyMeta}>{dynasty.periodLabel}</span>
                <span className={styles.journeyTitle}>{title}</span>
                <span className={styles.journeyMeta}>{dynasty.name} · {plural(dynasty.placeCount, 'place')}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default function Home() {
  useTitle()
  const { places, districts, dynasties, stats, ready } = useCatalogue()
  const navigate = useNavigate()
  const [q, setQ] = useState('')

  if (!ready) return <div className={styles.heroPlaceholder} role="status"><span className="visuallyHidden">Loading places…</span></div>

  const feature = places.find((p) => p.id === 'pattadakal') ?? places.find((p) => p.unesco && p.image)
  const lesserKnown = places.filter((p) => p.image && !p.featured && !p.unesco && p.protection !== 'NOT_STATED').slice(0, 12)
  const used = districts.filter((d) => d.placeCount > 0)
  const marks = used.filter((d) => d.centreLat).map((d) => ({ id: d.id, lat: d.centreLat, lon: d.centreLon, to: `/districts/${d.id}`, label: `${d.name}: ${plural(d.placeCount, 'place')}`, size: 3 + Math.sqrt(d.placeCount) * 1.5 }))
  const closing = places.find((p) => p.id === 'gol-gumbaz') ?? places.find((p) => p.image)

  const search = (event) => {
    event.preventDefault()
    navigate(q.trim() ? `/places?q=${encodeURIComponent(q.trim())}` : '/places')
  }

  return (
    <>
      <Hero places={places} />

      <form className={`${styles.search} wrap`} role="search" onSubmit={search}>
        <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5" /><path d="M12.5 12.5L17 17" /></svg>
        <input type="search" value={q} onChange={(event) => setQ(event.target.value)} placeholder="Search a temple, fort, district or dynasty" aria-label="Search places" />
        <button type="submit" className="button">Search</button>
      </form>

      <Journeys dynasties={dynasties} places={places} />

      {stats && (
        <section className={`wrap ${styles.numbers} onDark`} aria-label="The collection in numbers">
          <div><strong>{stats.places}</strong><span>historical places</span></div>
          <div><strong>{stats.districtsWithPlaces}</strong><span>districts</span></div>
          <div><strong>{stats.dynasties}</strong><span>dynasties</span></div>
          <div><strong>{stats.photographs}</strong><span>credited photographs</span></div>
        </section>
      )}

      {feature && (
        <section className={`wrap ${styles.featureWrap}`} aria-labelledby="feature">
          <Link className={`${styles.feature} onDark`} to={`/places/${feature.id}`}>
            <img src={big(feature.image.file)} alt="" loading="lazy" />
            <span className={styles.featureText}>
              <span className="kicker">UNESCO World Heritage Site</span>
              <span id="feature" className={styles.featureTitle}>{feature.name}</span>
              <span className={styles.featureLine}>{feature.summary.split('. ')[0]}.</span>
              <span className="buttonLight">Read the story</span>
            </span>
          </Link>
        </section>
      )}

      {lesserKnown.length > 0 && (
        <Carousel title="Lesser-known places" intro="Protected monuments that deserve as much attention as the famous ones." action={<Link to="/places">See all</Link>}>
          {lesserKnown.map((place) => <li key={place.id}><PlaceCard place={place} variant="portrait" /></li>)}
        </Carousel>
      )}

      <section className={`wrap ${styles.panels}`} aria-label="Find places by district or distance">
        <div className={styles.panel}>
          <div>
            <h2>District by district</h2>
            <p>Places in {used.length} districts. A larger dot means more places.</p>
            <ul className={styles.districtChips}>
              {[...used].sort((a, b) => b.placeCount - a.placeCount).slice(0, 8).map((d) => (
                <li key={d.id}><Link to={`/districts/${d.id}`}>{d.name}<span>{d.placeCount}</span></Link></li>
              ))}
            </ul>
            <Link className="buttonGhost" to="/districts">All districts</Link>
          </div>
          <div className={styles.mapBox}><StateMap marks={marks} label="Districts with recorded places" /></div>
        </div>
        <div id="near" className={`${styles.panel} ${styles.nearPanel}`}>
          <div>
            <h2>What is near you?</h2>
            <p>The closest places to where you are, or to any district.</p>
          </div>
          <NearMe limit={4} />
        </div>
      </section>

      {closing && (
        <section className={`wrap ${styles.closeWrap}`} aria-labelledby="plan">
          <div className={`${styles.close} onDark`}>
            <img src={big(closing.image.file)} alt="" loading="lazy" />
            <div className={styles.closeText}>
              <h2 id="plan">Plan your route</h2>
              <p>Every place on one map, with directions from where you are.</p>
              <div className={styles.closeActions}>
                <Link className="buttonLight" to="/map">Open the map</Link>
                <Link className="buttonGhost" to="/places">Browse places</Link>
              </div>
            </div>
          </div>
        </section>
      )}
    </>
  )
}
