import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { hasApi } from './api.js'

// Members sign in with a mobile number and a one-time code. The API returns a session token,
// kept in this browser until the member signs out or it expires (30 days).
const API = import.meta.env.VITE_API_URL?.replace(/\/+$/, '')
const KEY = 'heritage.session'

const AuthContext = createContext(null)

function readToken() {
  try {
    return localStorage.getItem(KEY)
  } catch {
    return null
  }
}

function writeToken(token) {
  try {
    if (token) localStorage.setItem(KEY, token)
    else localStorage.removeItem(KEY)
  } catch {
    // Private windows may refuse storage; the session then lasts until the tab closes.
  }
}

/** Calls the API and turns its problem-detail errors into readable messages. */
export async function call(path, { token, method = 'GET', body, signal } = {}) {
  if (!hasApi) {
    const error = new Error('Sign-in needs the live server, which is not connected to this copy of the site.')
    error.status = 0
    throw error
  }
  let response
  try {
    response = await fetch(`${API}${path}`, {
      method,
      signal: signal ?? AbortSignal.timeout(90_000),
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch (cause) {
    if (signal?.aborted) throw cause
    const error = new Error('The server did not answer. It may be waking up: wait a moment and try again.')
    error.status = 0
    throw error
  }
  if (response.status === 204) return null
  const data = await response.json().catch(() => null)
  if (!response.ok) {
    const fields = data?.fields ? Object.values(data.fields)[0] : null
    const error = new Error(fields ? `Check this: ${fields}.` : data?.detail || `The server answered ${response.status}.`)
    error.status = response.status
    throw error
  }
  return data
}

/** Anonymous counts for the administrator's insights: one per visit, and one per place per visit. */
export function track(path) {
  if (!hasApi) return
  try {
    const key = `heritage.tracked:${path}`
    if (sessionStorage.getItem(key)) return
    sessionStorage.setItem(key, '1')
  } catch {
    // Without storage, count anyway; the server limits floods.
  }
  fetch(`${API}${path}`, { method: 'POST', keepalive: true }).catch(() => {})
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(readToken)
  // status: 'checking' (a saved token is being confirmed), 'in' or 'out'
  const [state, setState] = useState({ status: token ? 'checking' : 'out', member: null })

  useEffect(() => track('/api/track/visit'), [])

  useEffect(() => {
    if (!token) {
      setState({ status: 'out', member: null })
      return undefined
    }
    const controller = new AbortController()
    call('/api/me', { token, signal: controller.signal })
      .then((member) => setState({ status: 'in', member }))
      .catch((error) => {
        if (controller.signal.aborted) return
        if (error.status === 401) {
          writeToken(null)
          setToken(null)
        }
        // A sleeping server is not a signed-out member: keep the token and try again on the next visit.
        else setState({ status: 'out', member: null, unreachable: true })
      })
    return () => controller.abort()
  }, [token])

  const requestCode = useCallback((phone) => call('/api/auth/code', { method: 'POST', body: { phone } }), [])

  const verify = useCallback(async (phone, code) => {
    const session = await call('/api/auth/verify', { method: 'POST', body: { phone, code } })
    writeToken(session.token)
    setState({ status: 'in', member: session.member })
    setToken(session.token)
    return session.member
  }, [])

  const saveProfile = useCallback(async (profile) => {
    const member = await call('/api/me/profile', { token, method: 'PUT', body: profile })
    setState({ status: 'in', member })
    return member
  }, [token])

  const signOut = useCallback(async () => {
    const old = token
    writeToken(null)
    setToken(null)
    setState({ status: 'out', member: null })
    if (old) await call('/api/auth/sign-out', { method: 'POST', token: old }).catch(() => {})
  }, [token])

  const value = useMemo(
    () => ({ ...state, token, isAdmin: state.member?.role === 'ADMIN', requestCode, verify, saveProfile, signOut }),
    [state, token, requestCode, verify, saveProfile, signOut],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)
