import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import DataStatus from './DataStatus.jsx'
import { useAuth } from '../data/AuthContext.jsx'
import styles from './Layout.module.css'

const NAV = [
  ['/places', 'Places'],
  ['/districts', 'Districts'],
  ['/dynasties', 'Dynasties'],
  ['/map', 'Map'],
  ['/about', 'About'],
]

// Pages that open on a full-bleed photograph, under a transparent header.
const PHOTO_PAGES = [/^\/$/, /^\/profile$/, /^\/places\/[^/]+$/, /^\/districts\/[^/]+$/, /^\/dynasties\/[^/]+$/]

function Mark() {
  return (
    <svg className={styles.mark} viewBox="0 0 32 36" aria-hidden="true">
      <path d="M3 35V15C3 7.5 8.8 2 16 2s13 5.5 13 13v20" />
      <path d="M10 35V18c0-3.9 2.7-7 6-7s6 3.1 6 7v17" />
    </svg>
  )
}

function Account() {
  const { status, member } = useAuth()
  if (status === 'in' && member?.profileComplete) {
    const isAdmin = member.role === 'ADMIN'
    const initials = member.fullName.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('')
    return (
      <>
      {isAdmin && <NavLink className={styles.adminLink} to="/admin">Admin</NavLink>}
      <Link className={styles.avatar} to="/profile" aria-label={`Your profile, ${member.fullName}`} title={member.fullName}>
        {initials}
      </Link>
      </>
    )
  }
  if (status === 'checking') return <span className={styles.avatar} aria-hidden="true" />
  return <Link className={styles.signIn} to="/sign-in">Sign in</Link>
}

export default function Layout() {
  const { pathname, hash } = useLocation()
  const overPhoto = PHOTO_PAGES.some((re) => re.test(pathname))
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const menuButton = useRef(null)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // A new page starts at the top, or at the section its address names.
  useEffect(() => {
    setMenuOpen(false)
    if (hash) {
      const target = document.getElementById(decodeURIComponent(hash.slice(1)))
      if (target) {
        target.scrollIntoView({ behavior: 'instant' })
        return
      }
    }
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname, hash])

  useEffect(() => {
    if (!menuOpen) return undefined
    const close = (event) => {
      if (event.key === 'Escape') {
        setMenuOpen(false)
        menuButton.current?.focus()
      }
    }
    document.addEventListener('keydown', close)
    return () => document.removeEventListener('keydown', close)
  }, [menuOpen])

  const clear = overPhoto && !scrolled && !menuOpen
  return (
    <div className={styles.shell}>
      <a className={styles.skip} href="#main">Skip to content</a>
      <header className={`${styles.header} ${clear ? `${styles.clear} onDark` : styles.solid}`}>
        <Link className={styles.brand} to="/" aria-label="Karnataka Heritage, home">
          <Mark />
          <span>
            Karnataka Heritage
            <small lang="kn">ಕರ್ನಾಟಕ ಪರಂಪರೆ</small>
          </span>
        </Link>
        <nav className={`${styles.nav} ${menuOpen ? styles.navOpen : ''}`} id="site-menu" aria-label="Main">
          {NAV.map(([to, label]) => <NavLink key={to} to={to}>{label}</NavLink>)}
          <Link className={styles.mobileOnly} to="/condition">Condition record</Link>
        </nav>
        <div className={styles.actions}>
          <Link className={styles.searchLink} to="/places" aria-label="Search places">
            <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5" /><path d="M12.5 12.5L17 17" /></svg>
          </Link>
          <Link className={styles.plan} to="/map">Plan a visit</Link>
          <Account />
          <button
            ref={menuButton}
            type="button"
            className={styles.menuButton}
            aria-expanded={menuOpen}
            aria-controls="site-menu"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span /><span />
          </button>
        </div>
      </header>
      <DataStatus />
      <main id="main" className={`${styles.main} ${overPhoto ? '' : styles.underHeader}`} tabIndex="-1">
        <Outlet />
      </main>
      <footer className={`${styles.footer} onDark`}>
        <div className={`wrap ${styles.footerGrid}`}>
          <div className={styles.footerBrand}>
            <Link className={styles.brand} to="/"><Mark /><span>Karnataka Heritage<small lang="kn">ಕರ್ನಾಟಕ ಪರಂಪರೆ</small></span></Link>
            <p>Historical places of Karnataka, each with its sources. A student project for UN Sustainable Development Goal 11.4.</p>
          </div>
          <nav aria-label="Explore">
            <h2>Explore</h2>
            <ul>{NAV.slice(0, 4).map(([to, label]) => <li key={to}><Link to={to}>{label}</Link></li>)}</ul>
          </nav>
          <nav aria-label="Project">
            <h2>Project</h2>
            <ul>
              <li><Link to="/about">About</Link></li>
              <li><Link to="/condition">Condition record</Link></li>
              <li><Link to="/about#questions">Questions</Link></li>
              <li><Link to="/privacy">Privacy</Link></li>
              <li><Link to="/terms">Terms of use</Link></li>
            </ul>
          </nav>
          <div>
            <h2>Sources</h2>
            <p>Text from Wikipedia (CC BY-SA 4.0). Photographs from Wikimedia Commons, credited on each page. Maps © OpenStreetMap contributors.</p>
          </div>
        </div>
      </footer>
    </div>
  )
}
