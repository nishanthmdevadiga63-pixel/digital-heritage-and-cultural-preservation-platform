import { useMemo, useState } from 'react'
import { useCatalogue } from '../data/CatalogueContext.jsx'
import { useAuth } from '../data/AuthContext.jsx'
import styles from '../pages/Account.module.css'

/** Name and native place. Used when a member first signs in, and to edit the profile later. */
export default function ProfileForm({ submitLabel = 'Save profile', onSaved, onCancel }) {
  const { member, saveProfile } = useAuth()
  const { districts, places } = useCatalogue()
  const [fullName, setFullName] = useState(member?.fullName ?? '')
  const [district, setDistrict] = useState(member?.nativeDistrict?.id ?? '')
  const [town, setTown] = useState(member?.nativeTown ?? '')
  const [place, setPlace] = useState(member?.nativePlace?.id ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const sortedDistricts = useMemo(() => [...districts].sort((a, b) => a.name.localeCompare(b.name)), [districts])
  const districtPlaces = useMemo(
    () => places.filter((p) => p.districtId === district).sort((a, b) => a.name.localeCompare(b.name)),
    [places, district],
  )

  async function submit(event) {
    event.preventDefault()
    setError('')
    if (fullName.trim().length < 2) return setError('Enter your name.')
    if (!district) return setError('Choose your native district.')
    setBusy(true)
    try {
      const saved = await saveProfile({ fullName: fullName.trim(), nativeDistrictId: district, nativeTown: town.trim(), nativePlaceId: place || null })
      onSaved?.(saved)
    } catch (failure) {
      setError(failure.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className={styles.form} onSubmit={submit} noValidate>
      <label className={styles.field}>
        <span>Your name</span>
        <input value={fullName} onChange={(e) => setFullName(e.target.value)} autoComplete="name" maxLength={100} required />
      </label>
      <label className={styles.field}>
        <span>Native district</span>
        <select
          value={district}
          onChange={(e) => {
            setDistrict(e.target.value)
            setPlace('')
          }}
          required
        >
          <option value="">Choose a district</option>
          {sortedDistricts.map((d) => <option key={d.id} value={d.id}>{d.name} · {d.nameKn}</option>)}
        </select>
      </label>
      <label className={styles.field}>
        <span>Town or village <em>optional</em></span>
        <input value={town} onChange={(e) => setTown(e.target.value)} autoComplete="address-level2" maxLength={120} placeholder="For example, Melukote" />
      </label>
      <label className={styles.field}>
        <span>Heritage place you grew up near <em>optional</em></span>
        <select value={place} onChange={(e) => setPlace(e.target.value)} disabled={!district || districtPlaces.length === 0}>
          <option value="">{!district ? 'Choose a district first' : districtPlaces.length ? 'None chosen' : 'No places listed in this district yet'}</option>
          {districtPlaces.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </label>
      {error && <p className={styles.error} role="alert">{error}</p>}
      <div className={styles.formActions}>
        <button className="button" type="submit" disabled={busy}>{busy ? 'Saving…' : submitLabel}</button>
        {onCancel && <button className="buttonGhost" type="button" onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  )
}
