import { useEffect, useRef, useState } from 'react'
import styles from './Carousel.module.css'

const Arrow = ({ flip }) => (
  <svg viewBox="0 0 20 20" aria-hidden="true"><path d={flip ? 'M12 4L6 10L12 16' : 'M8 4L14 10L8 16'} /></svg>
)

/** A horizontal row that scrolls by touch, trackpad or the round arrow buttons. */
export default function Carousel({ title, intro, action, children, label, tone }) {
  const track = useRef(null)
  const [edges, setEdges] = useState({ start: true, end: false })
  const update = () => {
    const el = track.current
    if (!el) return
    setEdges({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth > el.scrollWidth - 8 })
  }
  useEffect(() => {
    update()
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [children])
  const move = (direction) => track.current?.scrollBy({ left: direction * track.current.clientWidth * 0.8, behavior: 'smooth' })

  return (
    <section className={`${styles.carousel} ${tone === 'dark' ? 'onDark' : ''}`} aria-label={label ?? title}>
      <div className={`wrap ${styles.head}`}>
        <div>
          <h2>{title}</h2>
          {intro && <p>{intro}</p>}
        </div>
        <div className={styles.controls}>
          {action}
          <button type="button" className="roundButton" onClick={() => move(-1)} disabled={edges.start} aria-label="Scroll back"><Arrow flip /></button>
          <button type="button" className="roundButton" onClick={() => move(1)} disabled={edges.end} aria-label="Scroll forward"><Arrow /></button>
        </div>
      </div>
      <ul className={styles.track} ref={track} onScroll={update}>
        {children}
      </ul>
    </section>
  )
}
