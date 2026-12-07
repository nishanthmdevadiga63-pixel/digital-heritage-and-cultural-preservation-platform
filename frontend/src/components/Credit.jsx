export default function Credit({ image }) {
  return (
    <>
      Photo: <a href={image.source} target="_blank" rel="noreferrer">{image.author}</a>,{' '}
      {image.licenceUrl
        ? <a href={image.licenceUrl} target="_blank" rel="noreferrer">{image.licence}</a>
        : image.licence}
    </>
  )
}
