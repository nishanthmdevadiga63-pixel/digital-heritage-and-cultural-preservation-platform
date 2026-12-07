import { useId, useRef, useState } from 'react'
import styles from './Tabs.module.css'

/** tabs: [{ id, label, content }]. Arrow keys move between tabs, as in a native tab list. */
export default function Tabs({ tabs, label }) {
  const [active, setActive] = useState(tabs[0].id)
  const base = useId()
  const buttons = useRef([])
  const move = (event, index) => {
    const step = { ArrowRight: 1, ArrowLeft: -1, Home: -index, End: tabs.length - 1 - index }[event.key]
    if (step === undefined) return
    event.preventDefault()
    const next = (index + step + tabs.length) % tabs.length
    setActive(tabs[next].id)
    buttons.current[next]?.focus()
  }
  return (
    <div className={styles.tabs}>
      <div role="tablist" aria-label={label} className={styles.list}>
        {tabs.map((tab, n) => (
          <button
            key={tab.id}
            ref={(node) => { buttons.current[n] = node }}
            type="button"
            role="tab"
            id={`${base}-${tab.id}-tab`}
            aria-selected={active === tab.id}
            aria-controls={`${base}-${tab.id}`}
            tabIndex={active === tab.id ? 0 : -1}
            onClick={() => setActive(tab.id)}
            onKeyDown={(event) => move(event, n)}
          >
            {tab.label}
          </button>
        ))}
      </div>
      {tabs.map((tab) => (
        <div
          key={tab.id}
          role="tabpanel"
          id={`${base}-${tab.id}`}
          aria-labelledby={`${base}-${tab.id}-tab`}
          hidden={active !== tab.id}
          tabIndex={0}
          className={styles.panel}
        >
          {tab.content}
        </div>
      ))}
    </div>
  )
}
