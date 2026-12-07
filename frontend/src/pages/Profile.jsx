import { useMemo, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router'
import { useAuth } from '../data/AuthContext.jsx'
import { useCatalogue } from '../data/CatalogueContext.jsx'
import { formatDate, plural, thumbUrl } from '../lib/places.js'
import useTitle from '../lib/useTitle.js'
import PlaceGrid from '../components/PlaceGrid.jsx'
import ProfileForm from '../components/ProfileForm.jsx'
import styles from './Account.module.css'

const initials = (name = '') =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join('') || '·'

const formatPhone = (phone) => `+91 ${phone.slice(0, 5)} ${phone.slice(5)}`

export default function Profile() {
  const { status, member, isAdmin, signOut, unreachable } = useAuth()
  const { places, placeById, ready } = useCatalogue()
  const navigate = useNavigate()
  const [editing, setEditing] = useState(false)
  useTitle(member?.fullName ?? 'Your profile')

  const district = member?.nativeDistrict
  const home = useMemo(() => places.filter((p) => p.districtId === district?.id), [places, district])
  const homePlace = member?.nativePlace ? placeById[member.nativePlace.id] : null
  const cover = homePlace?.image ?? home.find((p) => p.image)?.image

  // The header is see-through on this page, so waiting states sit on the same dark band as the photo.
  const waiting = (text) => (
    <section className={`${styles.profileHero} onDark`}>
      <p className="wrap" role="status" style={{ position: 'relative', zIndex: 1 }}>{text}</p>
    </section>
  )
  if (status === 'checking') return waiting('Opening your profile…')
  if (status !== 'in') {
    if (unreachable) return waiting('The server is not answering, so your profile cannot open. Try again in a minute.')
    return <Navigate to="/sign-in" replace state={{ from: '/profile' }} />
  }
  if (!member.profileComplete) return <Navigate to="/sign-in" replace state={{ from: '/profile' }} />

  return (
    <div>
      <section className={`${styles.profileHero} onDark`} aria-label="Your profile">
        <img src={cover ? thumbUrl(cover.file, 1920) : '/images/mysore-palace-2.jpg'} alt="" />
        <div className={`wrap ${styles.profileBody}`}>
          <div className={styles.who}>
            <span className={styles.avatar} aria-hidden="true">{initials(member.fullName)}</span>
            <div>
              <p className="kicker" lang="kn">{district?.nameKn}</p>
              <h1>{member.fullName}{isAdmin && <span className={styles.role}>Administrator</span>}</h1>
              <p>From {[member.nativeTown, district?.name].filter(Boolean).join(', ')} · {formatPhone(member.phone)}</p>
            </div>
          </div>
          <div className={styles.heroActions}>
            {isAdmin && <Link className="buttonLight" to="/admin">Admin insights</Link>}
            <button className={isAdmin ? 'buttonGhost' : 'buttonLight'} type="button" onClick={() => setEditing(true)}>Edit profile</button>
            <button className="buttonGhost" type="button" onClick={async () => { await signOut(); navigate('/') }}>Sign out</button>
          </div>
        </div>
      </section>

      <div className="wrap">
        <dl className={styles.facts}>
          <div className={styles.fact}>
            <dt>Native district</dt>
            <dd><Link to={`/districts/${district.id}`}>{district.name}</Link><small lang="kn">{district.nameKn}</small></dd>
          </div>
          <div className={styles.fact}>
            <dt>Heritage places there</dt>
            <dd>{ready ? plural(home.length, 'place') : '…'}</dd>
          </div>
          <div className={styles.fact}>
            <dt>Grew up near</dt>
            <dd>{member.nativePlace ? <Link to={`/places/${member.nativePlace.id}`}>{member.nativePlace.name}</Link> : 'Not chosen'}</dd>
          </div>
          <div className={styles.fact}>
            <dt>Member since</dt>
            <dd>{formatDate(member.createdAt.slice(0, 10), 'long')}</dd>
          </div>
        </dl>

        {editing && (
          <section className={styles.section} aria-labelledby="edit-heading">
            <div className={styles.editBox}>
              <h2 id="edit-heading">Edit your profile</h2>
              <ProfileForm onSaved={() => setEditing(false)} onCancel={() => setEditing(false)} />
            </div>
          </section>
        )}

        <section className={styles.section} aria-labelledby="home-heading">
          <div className="sectionHead">
            <div>
              <p className="kicker" lang="kn">ನಿಮ್ಮ ಊರಿನ ಪರಂಪರೆ</p>
              <h2 id="home-heading">Heritage of {district.name}</h2>
            </div>
            <Link to={`/places?district=${district.id}`}>Search this district</Link>
          </div>
          {home.length
            ? <PlaceGrid places={homePlace ? [homePlace, ...home.filter((p) => p.id !== homePlace.id)] : home} label={`Places in ${district.name}`} />
            : <p className={styles.empty}>No places in {district.name} are listed yet. <Link to="/places">See places across Karnataka</Link>.</p>}
        </section>

      </div>
    </div>
  )
}
