import { Navigate, Outlet, useLocation } from 'react-router'
import { useAuth } from '../data/AuthContext.jsx'

/**
 * Pages inside need a signed-in member with a profile. Everyone else is sent to sign in (or to finish the
 * profile) and returned here afterwards. With adminOnly, members who are not the administrator see a refusal;
 * the API refuses them too, so this only spares them a broken page.
 */
export default function RequireMember({ adminOnly = false }) {
  const { status, member, isAdmin, unreachable } = useAuth()
  const { pathname, search, hash } = useLocation()

  if (status === 'checking') return <p className="status" role="status">Checking your sign-in…</p>
  if (status !== 'in' || !member?.profileComplete) {
    if (unreachable) {
      return (
        <div className="status" role="status">
          <h1>The server is waking up</h1>
          <p>Signing in needs the server, which is not answering yet. Refresh the page in a minute.</p>
        </div>
      )
    }
    return <Navigate to="/sign-in" replace state={{ from: `${pathname}${search}${hash}` }} />
  }
  if (adminOnly && !isAdmin) {
    return (
      <div className="status" role="alert">
        <h1>For the administrator only</h1>
        <p>This page is open only to the site administrator.</p>
      </div>
    )
  }
  return <Outlet />
}
