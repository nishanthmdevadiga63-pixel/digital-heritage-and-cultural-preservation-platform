import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { searchPlaces } from '../data/api.js'
import { useCatalogue } from '../data/CatalogueContext.jsx'
import useLoad from '../data/useLoad.js'
import { plural } from '../lib/places.js'
import useTitle from '../lib/useTitle.js'
import PlaceGrid from '../components/PlaceGrid.jsx'
import Pagination from '../components/Pagination.jsx'
import styles from './Explore.module.css'

const KEYS = ['q', 'district', 'category', 'dynasty', 'era', 'unesco', 'visited', 'sort', 'page']
const SORTS = [
  ['', 'Best match first'],
  ['name', 'Name, A to Z'],
  ['oldest', 'Oldest first'],
  ['newest', 'Newest first'],
  ['district', 'District'],
]

export default function Explore() {
  const catalogue = useCatalogue()
  const { districts, categories, dynasties, eras, districtById, categoryById, dynastyById, eraById, ready } = catalogue
  const [params, setParams] = useSearchParams()
  const query = Object.fromEntries(KEYS.map((key) => [key, params.get(key) ?? '']))
  const page = Number(query.page) || 1
  const [text, setText] = useState(query.q)
  const resultsTop = useRef(null)
  const [moreOpen, setMoreOpen] = useState(() => Boolean(params.get('district') || params.get('era') || params.get('dynasty') || params.get('unesco') || params.get('visited')))
  useTitle(query.q ? `“${query.q}”` : 'All places')

  // Filters live in the address bar, so a search can be shared and survives the back button.
  const update = (changes, keepPage = false) => {
    const next = new URLSearchParams(params)
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value)
      else next.delete(key)
    }
    if (!keepPage) next.delete('page')
    setParams(next, { replace: !('page' in changes) })
  }

  // Typing searches after a short pause.
  useEffect(() => setText(query.q), [query.q])
  useEffect(() => {
    if (text === query.q) return undefined
    const timer = setTimeout(() => update({ q: text.trim() }), 300)
    return () => clearTimeout(timer)
    // update is rebuilt on each render; text is the trigger.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text])

  const key = ready ? `${catalogue.source}|${params.toString()}` : null
  const { data, error, loading } = useLoad((signal) => searchPlaces(query, catalogue, signal), key)

  const goToPage = (n) => {
    update({ page: n > 1 ? String(n) : '' }, true)
    resultsTop.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const active = [
    query.q && ['q', `“${query.q}”`],
    query.district && ['district', districtById[query.district]?.name ?? query.district],
    query.category && ['category', categoryById[query.category]?.plural ?? query.category],
    query.dynasty && ['dynasty', dynastyById[query.dynasty]?.name ?? query.dynasty],
    query.era && ['era', eraById[query.era]?.name ?? query.era],
    query.unesco && ['unesco', 'UNESCO World Heritage'],
    query.visited && ['visited', 'Visited by our team'],
  ].filter(Boolean)
  const clearAll = () => setParams({}, { replace: true })

  const kinds = categories.filter((c) => c.placeCount > 0).sort((a, b) => b.placeCount - a.placeCount)
  const moreCount = ['district', 'era', 'dynasty', 'unesco', 'visited'].filter((k) => query[k]).length

  return (
    <div className={styles.page}>
      <header className={`wrap ${styles.head}`}>
        <p className="kicker" lang="kn">ಸ್ಥಳಗಳು</p>
        <h1>Find a place</h1>
        <div className={styles.searchRow}>
        <label className={styles.search}>
          <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5" /><path d="M12.5 12.5L17 17" /></svg>
          <span className="visuallyHidden">Search places</span>
          <input type="search" value={text} placeholder="Search a name, district or dynasty" onChange={(event) => setText(event.target.value)} />
        </label>
          <button type="button" className={styles.moreButton} aria-expanded={moreOpen} aria-controls="more-filters" onClick={() => setMoreOpen((open) => !open)}>
            <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 6h14M6 10h8M9 14h2" /></svg>
            Filters{moreCount > 0 && <span>{moreCount}</span>}
          </button>
        </div>
        <div className={styles.kindRow} role="group" aria-label="Kind of place">
          <button type="button" aria-pressed={!query.category} onClick={() => update({ category: '' })}>All</button>
          {kinds.slice(0, 7).map((c) => (
            <button key={c.id} type="button" aria-pressed={query.category === c.id} onClick={() => update({ category: query.category === c.id ? '' : c.id })}>{c.plural}</button>
          ))}
          {kinds.length > 7 && (
            <select aria-label="More kinds of place" value={kinds.slice(7).some((c) => c.id === query.category) ? query.category : ''} onChange={(event) => update({ category: event.target.value })}>
              <option value="">More kinds</option>
              {kinds.slice(7).map((c) => <option key={c.id} value={c.id}>{c.plural} ({c.placeCount})</option>)}
            </select>
          )}
        </div>
        <div id="more-filters" className={styles.more} hidden={!moreOpen}>
          <label className={styles.field}>
            <span>District</span>
            <select value={query.district} onChange={(event) => update({ district: event.target.value })}>
              <option value="">All districts</option>
              {districts.filter((d) => d.placeCount > 0).map((d) => <option key={d.id} value={d.id}>{d.name} ({d.placeCount})</option>)}
            </select>
          </label>
          <label className={styles.field}>
            <span>Period</span>
            <select value={query.era} onChange={(event) => update({ era: event.target.value })}>
              <option value="">Any period</option>
              {eras.filter((e) => e.placeCount > 0).map((e) => <option key={e.id} value={e.id}>{e.name} ({e.placeCount})</option>)}
            </select>
          </label>
          <label className={styles.field}>
            <span>Dynasty</span>
            <select value={query.dynasty} onChange={(event) => update({ dynasty: event.target.value })}>
              <option value="">Any dynasty</option>
              {dynasties.filter((d) => d.placeCount > 0).map((d) => <option key={d.id} value={d.id}>{d.name} ({d.placeCount})</option>)}
            </select>
          </label>
          <div className={styles.switches}>
            <label><input type="checkbox" checked={Boolean(query.unesco)} onChange={(event) => update({ unesco: event.target.checked ? 'true' : '' })} /> UNESCO World Heritage</label>
            <label><input type="checkbox" checked={Boolean(query.visited)} onChange={(event) => update({ visited: event.target.checked ? 'true' : '' })} /> Visited by our team</label>
          </div>
        </div>
      </header>

      <section className={`wrap ${styles.results}`} aria-labelledby="result-count" ref={resultsTop}>
        <div className={styles.resultsHead}>
          <h2 id="result-count" aria-live="polite">{data ? plural(data.total, 'place') : loading ? 'Searching…' : ''}</h2>
          <label className={styles.sort}>
            <span>Sort</span>
            <select value={query.sort} onChange={(event) => update({ sort: event.target.value })}>
              {SORTS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
        </div>
        {active.length > 0 && (
          <ul className={styles.tags} aria-label="Filters in use">
            {active.map(([k, label]) => (
              <li key={k}>
                <button type="button" onClick={() => update({ [k]: '' })} aria-label={`Remove filter ${label}`}>
                  {label}
                  <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 3L9 9M9 3L3 9" /></svg>
                </button>
              </li>
            ))}
            <li><button type="button" className={styles.clear} onClick={clearAll}>Clear all</button></li>
          </ul>
        )}

        {error && (
          <div className={styles.empty} role="alert">
            <h3>The search could not be completed</h3>
            <p>{error.message}. Check your connection and try again.</p>
            <button type="button" className="button" onClick={() => setParams(new URLSearchParams(params))}>Try again</button>
          </div>
        )}
        {data && data.total === 0 && (
          <div className={styles.empty}>
            <h3>No place matches</h3>
            <p>Try a shorter word, or remove a filter. Names are in English and Kannada.</p>
            <button type="button" className="button" onClick={clearAll}>Show all places</button>
          </div>
        )}
        {data && data.items.length > 0 && (
          <div className={loading ? styles.stale : undefined}>
            <PlaceGrid places={data.items} columns={3} label="Search results" />
            <Pagination page={data.page} totalPages={data.totalPages} onPage={goToPage} />
          </div>
        )}
        {!data && !error && <p className="status" role="status">Loading places…</p>}
      </section>
    </div>
  )
}
