import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useCatalogue } from '../data/CatalogueContext.jsx'
import { thumbUrl } from '../lib/places.js'
import { createIntroMusic } from '../lib/introMusic.js'
import styles from './IntroFilm.module.css'

// A six-second promo that plays by itself when someone opens the site, once per visit:
// six places, a closing title card, and an original score.
const SEEN = 'heritage.intro.seen'
const SHOT_MS = 900
const TITLE_MS = 1300
const LEAVE_MS = 700
// Longest wait for the photographs before the film starts anyway.
const LOAD_WAIT_MS = 1500

// Places in the order they appear, each with a local photograph in case the catalogue is slow.
const SHOTS = [
  { id: 'hampi', line: 'Vijayanagara · 14th century', fallback: '/images/srirangapatna-fort-2.jpg' },
  { id: 'mysore-palace', line: 'Wodeyars of Mysore', fallback: '/images/mysore-palace-1.jpg' },
  { id: 'chennakeshava-temple-belur', line: 'Hoysala · 12th century', fallback: '/images/chamundi-betta-1.jpg' },
  { id: 'gol-gumbaz', line: 'Adil Shahi · 17th century', fallback: '/images/mysore-palace-2.jpg' },
  { id: 'pattadakal', line: 'Chalukya · 8th century', fallback: '/images/shivagange-betta-1.jpg' },
  { id: 'srirangapatna-fort', line: 'River fort on the Kaveri', fallback: '/images/srirangapatna-fort-1.jpg' },
]

function alreadySeen() {
  try {
    return sessionStorage.getItem(SEEN) === '1'
  } catch {
    return false
  }
}

function markSeen() {
  try {
    sessionStorage.setItem(SEEN, '1')
  } catch {
    // Storage may be refused; the film then shows again on the next page load, which is harmless.
  }
}

// Social previews, page snapshots and automated checks get the site straight away.
const isRobot = () => typeof navigator !== 'undefined' && (navigator.webdriver || /bot|crawler|spider|headless/i.test(navigator.userAgent))

export default function IntroFilm() {
  const { placeById } = useCatalogue()
  // loading: the first frames are fetched; playing; leaving; done
  const [phase, setPhase] = useState(() => (alreadySeen() || isRobot() ? 'done' : 'loading'))
  const [shot, setShot] = useState(0)
  const [sound, setSound] = useState('waiting') // waiting | on | blocked | none
  const music = useRef(null)
  const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

  const shots = useMemo(() => SHOTS.map((s) => {
    const place = placeById[s.id]
    const file = place?.image?.file
    return {
      ...s,
      name: place?.name.replace(/,.*$/, '') ?? s.id.replace(/-/g, ' '),
      nameKn: place?.nameKn?.replace(/,.*$/, ''),
      src: file ? (file.startsWith('https://') ? thumbUrl(file, 1280) : `/images/${file}`) : s.fallback,
    }
  }), [placeById])

  // Skipping cuts the music; the film ending on its own lets the score finish and fade by itself.
  const finish = useCallback((skipped = false) => {
    markSeen()
    if (skipped) music.current?.stop()
    setPhase((current) => (current === 'done' ? current : 'leaving'))
  }, [])

  // Fetch the frames, then roll: as soon as the first two are in, or after a short wait at most.
  useEffect(() => {
    if (phase !== 'loading') return undefined
    markSeen()
    let started = false
    let loaded = 0
    const start = () => {
      if (started) return
      started = true
      setPhase('playing')
    }
    shots.forEach((s) => {
      const img = new Image()
      img.onload = img.onerror = () => {
        loaded += 1
        if (loaded >= 2) start()
      }
      img.src = s.src
    })
    const timer = setTimeout(start, LOAD_WAIT_MS)
    return () => clearTimeout(timer)
  }, [phase, shots])

  // Sound: play at once if the browser allows it, otherwise on the visitor's first tap or key press.
  useEffect(() => {
    if (phase !== 'playing' || music.current) return
    const player = createIntroMusic()
    music.current = player
    if (import.meta.env.DEV) window.__introMusic = player
    if (!player) {
      setSound('none')
      return
    }
    player.start().then((playing) => setSound(playing ? 'on' : 'blocked'))
  }, [phase])

  useEffect(() => {
    if (sound !== 'blocked' || phase !== 'playing') return undefined
    const unlock = () => {
      music.current?.unlock().then((playing) => playing && setSound('on'))
    }
    window.addEventListener('pointerdown', unlock, { capture: true })
    window.addEventListener('keydown', unlock, { capture: true })
    return () => {
      window.removeEventListener('pointerdown', unlock, { capture: true })
      window.removeEventListener('keydown', unlock, { capture: true })
    }
  }, [sound, phase])

  // Shot clock.
  useEffect(() => {
    if (phase !== 'playing') return undefined
    const wait = shot < shots.length ? SHOT_MS : TITLE_MS
    const timer = setTimeout(() => (shot < shots.length ? setShot((n) => n + 1) : finish()), wait)
    return () => clearTimeout(timer)
  }, [phase, shot, shots.length, finish])

  useEffect(() => {
    if (phase !== 'leaving') return undefined
    const timer = setTimeout(() => setPhase('done'), LEAVE_MS)
    return () => clearTimeout(timer)
  }, [phase])

  // While the film is up: no page scrolling, and Escape skips.
  useEffect(() => {
    if (phase === 'done') return undefined
    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'
    const onKey = (event) => event.key === 'Escape' && finish(true)
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = overflow
      document.removeEventListener('keydown', onKey)
    }
  }, [phase, finish])

  useEffect(() => () => music.current?.stop(0.05), [])

  if (phase === 'done') return null
  const showingTitle = phase === 'leaving' || (phase === 'playing' && shot >= shots.length)

  return (
    <div
      className={`${styles.film} ${phase === 'loading' ? styles.waiting : ''} ${phase === 'leaving' ? styles.leaving : ''} ${reduced ? styles.still : ''} onDark`}
      role="region"
      aria-label="Introduction to Karnataka Heritage"
    >
      <div className={styles.frames} aria-hidden="true">
        {shots.map((s, n) => (
          <img key={s.id} src={s.src} alt="" className={phase !== 'loading' && n === shot ? styles.on : n < shot ? styles.past : undefined} />
        ))}
      </div>
      <div className={styles.bars} aria-hidden="true" />

      {phase === 'loading' && (
        <div className={styles.title}>
          <svg className={styles.mark} viewBox="0 0 32 36" aria-hidden="true">
            <path d="M3 35V15C3 7.5 8.8 2 16 2s13 5.5 13 13v20" />
            <path d="M10 35V18c0-3.9 2.7-7 6-7s6 3.1 6 7v17" />
          </svg>
          <p className={styles.kn} lang="kn">ಕರ್ನಾಟಕ ಪರಂಪರೆ</p>
        </div>
      )}

      {phase === 'playing' && shot < shots.length && (
        <p key={shot} className={styles.caption}>
          {shots[shot].nameKn && <span lang="kn">{shots[shot].nameKn}</span>}
          <strong>{shots[shot].name}</strong>
          <small>{shots[shot].line}</small>
        </p>
      )}

      {showingTitle && (
        <div className={styles.title}>
          <svg className={styles.mark} viewBox="0 0 32 36" aria-hidden="true">
            <path d="M3 35V15C3 7.5 8.8 2 16 2s13 5.5 13 13v20" />
            <path d="M10 35V18c0-3.9 2.7-7 6-7s6 3.1 6 7v17" />
          </svg>
          <p className={styles.kn} lang="kn">ಕರ್ನಾಟಕ ಪರಂಪರೆ</p>
          <h2>Karnataka Heritage</h2>
          <p className={styles.tagline}>Two thousand years of stone and story</p>
        </div>
      )}

      {phase === 'playing' && (
        <div className={styles.progress} aria-hidden="true">
          <span style={{ animationDuration: `${shots.length * SHOT_MS + TITLE_MS}ms` }} />
        </div>
      )}

      {phase === 'playing' && sound === 'blocked' && (
        <p className={styles.soundHint} aria-hidden="true">
          <svg viewBox="0 0 20 20"><path d="M3 8v4h3l4 4V4L6 8zM13 7.5a3.5 3.5 0 010 5M15 5a7 7 0 010 10" /></svg>
          Tap anywhere for sound
        </p>
      )}

      {phase !== 'leaving' && (
        <button type="button" className={styles.skip} onClick={() => finish(true)}>Skip intro</button>
      )}
    </div>
  )
}
