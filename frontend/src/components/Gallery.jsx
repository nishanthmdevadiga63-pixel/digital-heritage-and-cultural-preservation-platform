import { useRef, useState } from 'react'
import { imageUrl, thumbUrl } from '../lib/places.js'
import Credit from './Credit.jsx'
import styles from './Gallery.module.css'

export default function Gallery({ place }) {
  const dialog = useRef(null)
  const [index, setIndex] = useState(0)
  const images = place.images
  const current = images[index] ?? images[0]
  const alt = (n) => `${place.name}, photograph ${n + 1} of ${images.length}`

  const open = (n) => {
    setIndex(n)
    dialog.current.showModal()
  }
  const step = (delta) => setIndex((n) => (n + delta + images.length) % images.length)

  return (
    <>
      <ul className={styles.grid}>
        {images.map((image, n) => (
          <li key={image.file}>
            <figure>
              <button type="button" onClick={() => open(n)} aria-label={`Open ${alt(n)} full screen`}>
                <img src={thumbUrl(image.file, 960)} alt={alt(n)} loading="lazy" />
              </button>
              <figcaption><Credit image={image} /></figcaption>
            </figure>
          </li>
        ))}
      </ul>
      <dialog
        ref={dialog}
        className={`${styles.viewer} onDark`}
        aria-label="Photograph viewer"
        onKeyDown={(event) => {
          if (event.key === 'ArrowRight') step(1)
          if (event.key === 'ArrowLeft') step(-1)
        }}
      >
        <img src={imageUrl(current.file)} alt={alt(index)} />
        <p><Credit image={current} /></p>
        <div className={styles.controls}>
          <button type="button" className="buttonLight" onClick={() => step(-1)}>Previous</button>
          <button type="button" className="buttonLight" onClick={() => step(1)}>Next</button>
          <button type="button" className="buttonGhost" onClick={() => dialog.current.close()}>Close</button>
        </div>
      </dialog>
    </>
  )
}
