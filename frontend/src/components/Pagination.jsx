import styles from './Pagination.module.css'

/** Page links with gaps: 1 … 4 5 6 … 12. */
function pages(current, total) {
  const set = new Set([1, total, current - 1, current, current + 1].filter((n) => n >= 1 && n <= total))
  const list = [...set].sort((a, b) => a - b)
  return list.flatMap((n, i) => (i > 0 && n - list[i - 1] > 1 ? ['gap' + n, n] : [n]))
}

export default function Pagination({ page, totalPages, onPage }) {
  if (totalPages <= 1) return null
  return (
    <nav className={styles.pager} aria-label="Pages of results">
      <button type="button" className="buttonGhost" disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</button>
      <ol>
        {pages(page, totalPages).map((n) =>
          typeof n === 'string' ? (
            <li key={n} aria-hidden="true" className={styles.gap}>…</li>
          ) : (
            <li key={n}>
              <button type="button" aria-current={n === page ? 'page' : undefined} aria-label={`Page ${n}`} onClick={() => onPage(n)}>{n}</button>
            </li>
          ),
        )}
      </ol>
      <button type="button" className="buttonGhost" disabled={page >= totalPages} onClick={() => onPage(page + 1)}>Next</button>
    </nav>
  )
}
