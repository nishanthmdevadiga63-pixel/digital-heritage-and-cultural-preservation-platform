import { useEffect, useState } from 'react'
import { useCatalogue } from '../data/CatalogueContext.jsx'
import styles from './DataStatus.module.css'

const QUIET_MS = 2500 // a quick answer needs no message

export default function DataStatus() {
  const { status, retry } = useCatalogue()
  const [slow, setSlow] = useState(false)

  useEffect(() => {
    setSlow(false)
    if (status !== 'waking' && status !== 'loading') return undefined
    const timer = setTimeout(() => setSlow(true), QUIET_MS)
    return () => clearTimeout(timer)
  }, [status])

  return (
    <div role="status">
      {status === 'waking' && slow && (
        <p className={styles.bar}>Fetching the latest information. The server can take about a minute to wake up; a saved copy is shown meanwhile.</p>
      )}
      {status === 'offline' && (
        <p className={styles.bar}>
          The server could not be reached, so a saved copy is shown. Recent updates may be missing.
          <button type="button" className="button" onClick={retry}>Try again</button>
        </p>
      )}
      {status === 'failed' && (
        <p className={styles.bar}>
          The list of places could not be loaded. Check your connection and try again.
          <button type="button" className="button" onClick={retry}>Try again</button>
        </p>
      )}
    </div>
  )
}
