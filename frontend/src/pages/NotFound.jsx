import { Link } from 'react-router'
import useTitle from '../lib/useTitle.js'

export default function NotFound() {
  useTitle('Page not found')
  return (
    <div className="status">
      <h1>This page is not here</h1>
      <p>The address may be mistyped, or the place has not been added yet.</p>
      <p style={{ marginTop: 20 }}><Link className="button" to="/">See all places</Link></p>
    </div>
  )
}
