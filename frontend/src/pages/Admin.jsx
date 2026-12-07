import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { call, useAuth } from '../data/AuthContext.jsx'
import { useCatalogue } from '../data/CatalogueContext.jsx'
import { formatDate } from '../lib/places.js'
import useTitle from '../lib/useTitle.js'
import styles from './Account.module.css'

const API = import.meta.env.VITE_API_URL?.replace(/\/+$/, '')


const number = (n) => Number(n ?? 0).toLocaleString('en-IN')

function Stat({ label, value, note }) {
  return (
    <div className={styles.fact}>
      <dt>{label}</dt>
      <dd>{value}{note && <small>{note}</small>}</dd>
    </div>
  )
}

function Ranked({ title, rows, empty, linkTo }) {
  const top = rows[0]?.count || 1
  return (
    <div className={styles.rankBox}>
      <h3>{title}</h3>
      {rows.length === 0 ? <p className={styles.rankEmpty}>{empty}</p> : (
        <ol className={styles.ranked}>
          {rows.map((row) => (
            <li key={row.id}>
              <span className={styles.rankName}><Link to={linkTo(row.id)}>{row.name}</Link></span>
              <span className={styles.rankValue}>{number(row.count)}</span>
              <span className={styles.rankBar} aria-hidden="true"><span style={{ width: `${(row.count / top) * 100}%` }} /></span>
            </li>
          ))}
        </ol>
      )}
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

  if (error) return <p className={styles.error} role="alert">{error}</p>
  if (!visits) return <p className={styles.empty} role="status">Loading the team photographs…</p>
  if (!visits.length) return <p className={styles.empty}>No field-visit photographs are on file yet.</p>
  return (
    <ul className={styles.visits}>
      {visits.map((visit) => (
        <li key={visit.file}>
          <figure>
            {visit.url
              ? <img src={visit.url} alt={`Project team members during the visit to ${visit.placeName}`} />
              : <div className={styles.visitPending} />}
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

export default function Admin() {
  useTitle('Admin insights')
  const { token } = useAuth()
  const { stats } = useCatalogue()
  const [insights, setInsights] = useState(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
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
    call('/api/admin/insights', { token, signal: controller.signal })
      .then(setInsights)
      .catch((failure) => !controller.signal.aborted && setError(failure.message))
    return () => controller.abort()
  }, [token, attempt])

  const m = insights?.members
  const v = insights?.visits
  return (
    <div className={styles.adminPage}>
      <div className="wrap">
        <header className={styles.adminHead}>
          <div>
            <p className="kicker">Administrator only</p>
            <h1>Insights</h1>
            <p className={styles.lede}>Counts only. Members&rsquo; names and numbers are never listed here.</p>
          </div>
          <button className="buttonGhost" type="button" onClick={() => setAttempt((n) => n + 1)}>Refresh</button>
        </header>

        {error && <p className={styles.error} role="alert">{error}</p>}
        {!insights && !error && <p className={styles.empty} role="status">Loading insights…</p>}

        {insights && (
          <>
            <section className={styles.adminSection} aria-labelledby="visits-heading">
              <h2 id="visits-heading">Visits</h2>
              <dl className={styles.facts}>
                <Stat label="Today" value={number(v.today)} />
                <Stat label="Last 7 days" value={number(v.last7Days)} />
                <Stat label="Last 30 days" value={number(v.last30Days)} />
                <Stat label="All time" value={number(v.total)} note={`${number(v.placeViews)} place pages read`} />
              </dl>
              <p className={styles.footnote}>A visit is one browser session opening the site. Nothing about the visitor is stored, only the day&rsquo;s total.</p>
            </section>

            <section className={styles.adminSection} aria-labelledby="members-heading">
              <h2 id="members-heading">Members</h2>
              <dl className={styles.facts}>
                <Stat label="Members" value={number(m.total)} note={`${number(m.profilesComplete)} with a profile`} />
                <Stat label="Joined in the last 7 days" value={number(m.joinedLast7Days)} />
                <Stat label="Signed in today" value={number(m.signedInToday)} />
                <Stat label="Signed in, last 7 days" value={number(m.signedInLast7Days)} />
              </dl>
              <p className={styles.footnote}>The administrator&rsquo;s own account is not counted.</p>
            </section>

            <section className={`${styles.adminSection} ${styles.rankGrid}`} aria-label="Where members come from and what they read">
              <Ranked title="Members by native district" rows={insights.membersByDistrict} empty="No members have made a profile yet." linkTo={(id) => `/districts/${id}`} />
              <Ranked title="Most-read places" rows={insights.mostViewedPlaces} empty="No place pages have been read yet." linkTo={(id) => `/places/${id}`} />
            </section>
          </>
        )}

        {stats && (
          <section className={styles.adminSection} aria-labelledby="catalogue-heading">
            <h2 id="catalogue-heading">Catalogue</h2>
            <dl className={styles.facts}>
              <Stat label="Places" value={number(stats.places)} />
              <Stat label="Districts covered" value={`${stats.districtsWithPlaces} of ${stats.districts}`} />
              <Stat label="Credited photographs" value={number(stats.photographs)} />
              <Stat label="Field visits" value={number(stats.teamVisits)} />
            </dl>
          </section>
        )}

        {team && (
          <section className={styles.adminSection} aria-labelledby="team-heading">
            <h2 id="team-heading">Project team</h2>
            <dl className={styles.teamGrid}>
              <div className={styles.fact}>
                <dt>Institution</dt>
                <dd>{team.institution}</dd>
              </div>
              <div className={styles.fact}>
                <dt>Team</dt>
                <dd><ul className={styles.names}>{team.members.map((name) => <li key={name}>{name}</li>)}</ul></dd>
              </div>
              <div className={styles.fact}>
                <dt>Guides</dt>
                <dd><ul className={styles.names}>{team.guides.map((name) => <li key={name}>{name}</li>)}</ul></dd>
              </div>
            </dl>
          </section>
        )}

        <section className={styles.adminSection} aria-labelledby="field-heading">
          <h2 id="field-heading">Team field visits</h2>
          <p className={styles.footnote}>The team&rsquo;s own GPS-stamped photographs. They are kept off the public pages.</p>
          <TeamVisits token={token} />
        </section>
      </div>
    </div>
  )
}
