import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { call, useAuth } from '../data/AuthContext.jsx'
import { useCatalogue } from '../data/CatalogueContext.jsx'
import { formatDate } from '../lib/places.js'
import useTitle from '../lib/useTitle.js'
import account from './Account.module.css'
import styles from './Insights.module.css'

const API = import.meta.env.VITE_API_URL?.replace(/\/+$/, '')


const number = (n) => Number(n ?? 0).toLocaleString('en-IN')
const plural = (n, one, many) => `${number(n)} ${Number(n) === 1 ? one : many}`
const percent = (part, whole) => (whole ? Math.round((part / whole) * 100) : 0)

const dayLabel = (iso, options = { day: 'numeric', month: 'short' }) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('en-GB', options)

const RESPONDENTS = {
  LOCAL_PERSON: 'Local residents',
  VISITOR: 'Visitors',
  GUIDE_OR_SHOPKEEPER: 'Guides and shopkeepers',
  AUTHORITY: 'Officials and caretakers',
  OTHER: 'Other',
}

/** This week against the week before, said in words so the colour is never the only signal. */
function Change({ now, before }) {
  const diff = now - before
  if (now === 0 && before === 0) return <span className={styles.flat}>None in the previous 7 days either</span>
  if (diff === 0) return <span className={styles.flat}>Same as the previous 7 days</span>
  return (
    <>
      <span className={diff > 0 ? styles.up : styles.down}>{number(Math.abs(diff))} {diff > 0 ? 'more' : 'fewer'}</span>
      {' '}than the previous 7 days
    </>
  )
}

// A rounded top for the scale so the gridlines land on readable numbers.
function scaleTop(max) {
  if (max <= 4) return 4
  const step = 10 ** Math.floor(Math.log10(max)) / 2
  return Math.ceil(max / step) * step
}

/** Thirty days as columns. Hover, touch or the arrow keys read out one day; the table below holds every value. */
function DayChart({ title, days, one, many }) {
  const [active, setActive] = useState(null)
  const plot = useRef(null)
  const total = days.reduce((sum, d) => sum + d.count, 0)
  const top = scaleTop(Math.max(0, ...days.map((d) => d.count)))
  const busiest = days.reduce((best, d) => (d.count > (best?.count ?? 0) ? d : best), null)
  const shown = active == null ? null : days[active]

  const pick = (event) => {
    const box = plot.current.getBoundingClientRect()
    const i = Math.floor(((event.clientX - box.left) / box.width) * days.length)
    setActive(Math.min(days.length - 1, Math.max(0, i)))
  }
  const keys = (event) => {
    const moves = { ArrowLeft: -1, ArrowRight: 1, Home: -days.length, End: days.length }
    if (!(event.key in moves)) return
    event.preventDefault()
    setActive((i) => Math.min(days.length - 1, Math.max(0, (i ?? days.length - 1) + moves[event.key])))
  }

  return (
    <figure className={styles.chart}>
      <div className={styles.chartTop}>
        <h3>{title}</h3>
        <p className={styles.readout} aria-live="polite">
          {shown
            ? <><strong>{dayLabel(shown.day, { weekday: 'short', day: 'numeric', month: 'short' })}</strong>: {plural(shown.count, one, many)}</>
            : <><strong>{plural(total, one, many)}</strong> in 30 days{busiest ? `, most on ${dayLabel(busiest.day)} (${number(busiest.count)})` : ''}</>}
        </p>
      </div>
      <div className={styles.plotWrap}>
        <div className={styles.yAxis} aria-hidden="true">
          <span>{number(top)}</span><span>{number(top / 2)}</span><span>0</span>
        </div>
        <div
          ref={plot}
          className={`${styles.plot} ${shown ? styles.hasActive : ''}`}
          style={{ gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))` }}
          role="img"
          tabIndex={0}
          aria-label={`${title}: ${plural(total, one, many)} over the last 30 days. Use the arrow keys to read each day.`}
          onPointerMove={pick}
          onPointerDown={pick}
          onPointerLeave={() => setActive(null)}
          onKeyDown={keys}
          onBlur={() => setActive(null)}
        >
          {days.map((d, i) => (
            <div key={d.day} className={`${styles.bar} ${d.count === 0 ? styles.zero : ''} ${i === active ? styles.active : ''}`}>
              <span style={{ height: `${(d.count / top) * 100}%` }} />
            </div>
          ))}
        </div>
        <div className={styles.xAxis} aria-hidden="true">
          <span>{dayLabel(days[0].day)}</span>
          <span>{dayLabel(days[Math.floor(days.length / 2)].day)}</span>
          <span>Today</span>
        </div>
      </div>
      <details className={styles.tableView}>
        <summary>Show as a table</summary>
        <div className={styles.tableScroll}>
          <table>
            <thead><tr><th scope="col">Day</th><th scope="col">{many[0].toUpperCase() + many.slice(1)}</th></tr></thead>
            <tbody>
              {[...days].reverse().map((d) => (
                <tr key={d.day}><td>{dayLabel(d.day, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</td><td>{number(d.count)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  )
}

function Ranked({ title, note, rows, empty, linkTo, label = (row) => row.name }) {
  const top = rows[0]?.count || 1
  const total = rows.reduce((sum, row) => sum + row.count, 0)
  return (
    <div className={styles.panel}>
      <h3>{title}</h3>
      {note && <p className={styles.panelNote}>{note}</p>}
      {rows.length === 0 ? <p className={styles.empty}>{empty}</p> : (
        <ol className={styles.ranked}>
          {rows.map((row) => (
            <li key={row.id}>
              <span className={styles.rankName}>{linkTo ? <Link to={linkTo(row.id)}>{label(row)}</Link> : label(row)}</span>
              <span className={styles.rankValue}>{number(row.count)}<small>{percent(row.count, total)}%</small></span>
              <span className={styles.rankBar} aria-hidden="true"><span style={{ width: `${(row.count / top) * 100}%` }} /></span>
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}

function Meter({ label, part, whole }) {
  return (
    <div className={styles.meter}>
      <p className={styles.meterText}>
        <span>{label}</span>
        <span><strong>{number(part)}</strong> of {number(whole)} ({percent(part, whole)}%)</span>
      </p>
      <div className={styles.meterTrack} aria-hidden="true"><span style={{ width: `${percent(part, whole)}%` }} /></div>
    </div>
  )
}

/** The team's own photographs, fetched with the administrator's session: the server gives them to no one else. */
function TeamVisits({ token }) {
  const [visits, setVisits] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    const urls = []
    call('/api/admin/team-photos', { token, signal: controller.signal })
      .then((list) => Promise.all(list.map(async (visit) => {
        const response = await fetch(`${API}/api/admin/team-photos/${encodeURIComponent(visit.file)}`, {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
        })
        if (!response.ok) return { ...visit, url: null }
        const url = URL.createObjectURL(await response.blob())
        urls.push(url)
        return { ...visit, url }
      })))
      .then((list) => !controller.signal.aborted && setVisits(list))
      .catch((failure) => !controller.signal.aborted && setError(failure.message))
    return () => {
      controller.abort()
      urls.forEach((url) => URL.revokeObjectURL(url))
    }
  }, [token])

  if (error) return <p className={account.error} role="alert">{error}</p>
  if (!visits) return <p className={account.empty} role="status">Loading the team photographs…</p>
  if (!visits.length) return <p className={account.empty}>No field-visit photographs are on file yet.</p>
  return (
    <ul className={account.visits}>
      {visits.map((visit) => (
        <li key={visit.file}>
          <figure>
            {visit.url
              ? <img src={visit.url} alt={`Project team members during the visit to ${visit.placeName}`} />
              : <div className={account.visitPending} />}
            <figcaption>
              <strong><Link to={`/places/${visit.placeId}`}>{visit.placeName}</Link></strong>
              <span>{formatDate(visit.date, 'long')}{visit.time ? ` at ${visit.time}` : ''}</span>
              <span>GPS {visit.lat.toFixed(5)}° N, {visit.lon.toFixed(5)}° E</span>
            </figcaption>
          </figure>
        </li>
      ))}
    </ul>
  )
}

/** The survey answers as a spreadsheet. The file needs the administrator's session, so it is fetched, then saved. */
async function downloadSurveys(token) {
  const response = await fetch(`${API}/api/admin/survey/export.csv`, { headers: { Authorization: `Bearer ${token}` } })
  if (!response.ok) throw new Error('The survey file could not be made. Try again in a moment.')
  const url = URL.createObjectURL(await response.blob())
  const link = Object.assign(document.createElement('a'), { href: url, download: `survey-responses-${new Date().toISOString().slice(0, 10)}.csv` })
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

const SECTIONS = [
  ['visits', 'Visits'], ['members', 'Members'], ['reading', 'Reading'], ['surveys', 'Surveys'],
  ['catalogue', 'Catalogue'], ['team', 'Team'], ['field', 'Field visits'],
]

function SectionHead({ id, title, note }) {
  return (
    <div className={styles.sectionHead}>
      <h2 id={`${id}-heading`}>{title}</h2>
      {note && <p>{note}</p>}
    </div>
  )
}

export default function Admin() {
  useTitle('Admin insights')
  const { token } = useAuth()
  const { stats } = useCatalogue()
  const [insights, setInsights] = useState(null)
  const [loadedAt, setLoadedAt] = useState(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [loading, setLoading] = useState(true)
  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState('')
  // The team is kept on the server, so it never ships in the website's public code.
  const [team, setTeam] = useState(null)

  useEffect(() => {
    const controller = new AbortController()
    call('/api/admin/team', { token, signal: controller.signal }).then(setTeam).catch(() => {})
    return () => controller.abort()
  }, [token])

  useEffect(() => {
    const controller = new AbortController()
    setError('')
    setLoading(true)
    call('/api/admin/insights', { token, signal: controller.signal })
      .then((answer) => { setInsights(answer); setLoadedAt(new Date()) })
      .catch((failure) => !controller.signal.aborted && setError(failure.message))
      .finally(() => !controller.signal.aborted && setLoading(false))
    return () => controller.abort()
  }, [token, attempt])

  const exportSurveys = () => {
    setExporting(true)
    setExportError('')
    downloadSurveys(token).catch((failure) => setExportError(failure.message)).finally(() => setExporting(false))
  }

  const m = insights?.members
  const v = insights?.visits
  const s = insights?.surveys
  return (
    <div className={account.adminPage}>
      <div className="wrap">
        <header className={styles.head}>
          <div>
            <h1>Insights</h1>
            <p className={styles.lede}>How the site is being used, for the administrator only. <strong>Counts only:</strong> members&rsquo; names and numbers are never listed here.</p>
          </div>
          <div className={styles.actions}>
            {loadedAt && <span className={styles.updated}>Updated {loadedAt.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</span>}
            <button className="buttonGhost" type="button" onClick={() => setAttempt((n) => n + 1)} disabled={loading}>
              {loading && insights ? 'Refreshing…' : 'Refresh'}
            </button>
            <button className="button" type="button" onClick={exportSurveys} disabled={exporting}>
              {exporting ? 'Preparing file…' : 'Download survey answers (CSV)'}
            </button>
            {exportError && <p className={styles.actionError} role="alert">{exportError}</p>}
          </div>
        </header>

        <nav aria-label="Sections of this page">
          <ul className={styles.jump}>
            {SECTIONS.map(([id, name]) => <li key={id}><a href={`#${id}`}>{name}</a></li>)}
          </ul>
        </nav>

        {error && (
          <p className={styles.error} role="alert">
            {error} <button className="buttonGhost" type="button" onClick={() => setAttempt((n) => n + 1)}>Try again</button>
          </p>
        )}
        {!insights && !error && <p className={styles.status} role="status">Loading insights…</p>}

        {insights && (
          <>
            <dl className={styles.summary}>
              <div>
                <dt>Visits, last 7 days</dt>
                <dd><span className={styles.big}>{number(v.last7Days)}</span><span className={styles.context}><Change now={v.last7Days} before={v.previous7Days} /></span></dd>
              </div>
              <div>
                <dt>Members</dt>
                <dd><span className={styles.big}>{number(m.total)}</span><span className={styles.context}>{plural(m.joinedLast7Days, 'joined', 'joined')} this week; <Change now={m.joinedLast7Days} before={m.joinedPrevious7Days} /></span></dd>
              </div>
              <div>
                <dt>Place pages read</dt>
                <dd><span className={styles.big}>{number(v.placeViews)}</span><span className={styles.context}>Across {number(v.placesViewed)} of {number(v.placesInCatalogue)} places</span></dd>
              </div>
              <div>
                <dt>Survey responses</dt>
                <dd><span className={styles.big}>{number(s.total)}</span><span className={styles.context}>{number(s.last30Days)} in the last 30 days, from {plural(s.placesCovered, 'place', 'places')}</span></dd>
              </div>
            </dl>

            <section id="visits" className={styles.section} aria-labelledby="visits-heading">
              <SectionHead id="visits" title="Visits" note="A visit is one browser session opening the site. Nothing about the visitor is stored, only the day’s total." />
              <div className={styles.split}>
                <div className={styles.panel}><DayChart title="Visits per day" days={insights.visitsByDay} one="visit" many="visits" /></div>
                <dl className={`${styles.panel} ${styles.figures}`}>
                  <div><dt>Today</dt><dd>{number(v.today)}</dd></div>
                  <div><dt>Last 7 days</dt><dd>{number(v.last7Days)}</dd></div>
                  <div><dt>Last 30 days</dt><dd>{number(v.last30Days)}</dd></div>
                  <div><dt>All time</dt><dd>{number(v.total)}</dd></div>
                  <div><dt>Pages read per visit</dt><dd>{v.total ? (v.placeViews / v.total).toFixed(1) : '–'}</dd></div>
                </dl>
              </div>
            </section>

            <section id="members" className={styles.section} aria-labelledby="members-heading">
              <SectionHead id="members" title="Members" note="The administrator’s own account is not counted." />
              <div className={styles.panel}><DayChart title="New members per day" days={insights.joinsByDay} one="new member" many="new members" /></div>
              <div className={styles.pair}>
                <div className={styles.panel}>
                  <h3>Activity</h3>
                  <dl className={styles.figures}>
                    <div><dt>Signed in today</dt><dd>{number(m.signedInToday)}</dd></div>
                    <div><dt>Signed in, last 7 days</dt><dd>{number(m.signedInLast7Days)}</dd></div>
                    <div><dt>Home districts</dt><dd>{number(m.districtsRepresented)}</dd></div>
                  </dl>
                  <Meter label="Finished their profile" part={m.profilesComplete} whole={m.total} />
                  <Meter label="Active in the last 7 days" part={m.signedInLast7Days} whole={m.total} />
                </div>
                <Ranked title="Members by home district" note="From finished profiles; the top eight." rows={insights.membersByDistrict} empty="No members have made a profile yet." linkTo={(id) => `/districts/${id}`} />
              </div>
            </section>

            <section id="reading" className={styles.section} aria-labelledby="reading-heading">
              <SectionHead id="reading" title="Reading" note="Which place pages are opened, and where those places are." />
              <div className={styles.panel}>
                <Meter label="Places read at least once" part={v.placesViewed} whole={v.placesInCatalogue} />
              </div>
              <div className={styles.pair}>
                <Ranked title="Most-read places" rows={insights.mostViewedPlaces} empty="No place pages have been read yet." linkTo={(id) => `/places/${id}`} />
                <Ranked title="Most-read districts" note="Page reads, grouped by the place’s district." rows={insights.viewsByDistrict} empty="No place pages have been read yet." linkTo={(id) => `/districts/${id}`} />
              </div>
            </section>

            <section id="surveys" className={styles.section} aria-labelledby="surveys-heading">
              <SectionHead id="surveys" title="Surveys" note="Answers are stored without names or numbers. Download the full answers as a spreadsheet with the button at the top." />
              <div className={styles.pair}>
                <Ranked title="Who answered" rows={insights.surveysByRespondent} empty="No survey responses yet." label={(row) => RESPONDENTS[row.id] ?? row.name} />
                <Ranked title="Responses by place" rows={insights.surveysByPlace} empty="No survey responses yet." linkTo={(id) => `/places/${id}`} />
              </div>
            </section>
          </>
        )}

        {stats && (
          <section id="catalogue" className={styles.section} aria-labelledby="catalogue-heading">
            <SectionHead id="catalogue" title="Catalogue" />
            <dl className={account.facts}>
              <div className={account.fact}><dt>Places</dt><dd>{number(stats.places)}</dd></div>
              <div className={account.fact}><dt>Districts covered</dt><dd>{stats.districtsWithPlaces} of {stats.districts}</dd></div>
              <div className={account.fact}><dt>Credited photographs</dt><dd>{number(stats.photographs)}</dd></div>
              <div className={account.fact}><dt>Field visits</dt><dd>{number(stats.teamVisits)}</dd></div>
            </dl>
          </section>
        )}

        {team && (
          <section id="team" className={styles.section} aria-labelledby="team-heading">
            <SectionHead id="team" title="Project team" />
            <dl className={account.teamGrid}>
              <div className={account.fact}>
                <dt>Institution</dt>
                <dd>{team.institution}</dd>
              </div>
              <div className={account.fact}>
                <dt>Team</dt>
                <dd><ul className={account.names}>{team.members.map((name) => <li key={name}>{name}</li>)}</ul></dd>
              </div>
              <div className={account.fact}>
                <dt>Guides</dt>
                <dd><ul className={account.names}>{team.guides.map((name) => <li key={name}>{name}</li>)}</ul></dd>
              </div>
            </dl>
          </section>
        )}

        <section id="field" className={styles.section} aria-labelledby="field-heading">
          <SectionHead id="field" title="Team field visits" note="The team’s own GPS-stamped photographs. They are kept off the public pages." />
          <TeamVisits token={token} />
        </section>
      </div>
    </div>
  )
}
