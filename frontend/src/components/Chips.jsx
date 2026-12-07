import { useState } from 'react'
import styles from './Chips.module.css'

/**
 * A single-choice row of chips with a count on each. Shows the first `visible` and a "+N more" chip.
 * options: [{ id, label, count }]. value: selected id or ''.
 */
export default function Chips({ legend, options, value, onChange, visible = 8, allLabel = 'All' }) {
  const [expanded, setExpanded] = useState(false)
  const selectedIndex = options.findIndex((o) => o.id === value)
  const limit = expanded || selectedIndex >= visible ? options.length : visible
  const hidden = options.length - limit
  return (
    <fieldset className={styles.group}>
      <legend>{legend}</legend>
      <div className={styles.row}>
        <button type="button" aria-pressed={!value} onClick={() => onChange('')}>{allLabel}</button>
        {options.slice(0, limit).map((option) => (
          <button
            key={option.id}
            type="button"
            aria-pressed={value === option.id}
            disabled={option.count === 0 && value !== option.id}
            onClick={() => onChange(value === option.id ? '' : option.id)}
          >
            {option.label}
            {option.count != null && <span>{option.count}</span>}
          </button>
        ))}
        {hidden > 0 && (
          <button type="button" className={styles.more} onClick={() => setExpanded(true)}>+ {hidden} more</button>
        )}
        {expanded && options.length > visible && selectedIndex < visible && (
          <button type="button" className={styles.more} onClick={() => setExpanded(false)}>Show fewer</button>
        )}
      </div>
    </fieldset>
  )
}
