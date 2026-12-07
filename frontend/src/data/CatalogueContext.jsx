import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { fetchCatalogue, fetchSavedCatalogue, hasApi } from './api.js'

const CatalogueContext = createContext(null)

const EMPTY = { places: [], districts: [], dynasties: [], eras: [], categories: [], stats: null }

// status: 'loading' (nothing to show yet), 'saved' (snapshot only), 'waking' (snapshot shown, server slow),
// 'live' or 'offline' (snapshot shown, server unreachable), 'failed' (nothing could be loaded)
export function CatalogueProvider({ children }) {
  const [attempt, setAttempt] = useState(0)
  const [state, setState] = useState({ ...EMPTY, status: 'loading', source: null })

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    let liveFailed = false
    let savedFailed = false
    // The saved copy appears at once; the live answer replaces it when the server responds.
    fetchSavedCatalogue()
      .then((saved) => {
        if (signal.aborted) return
        setState((current) =>
          current.source === 'live' ? current : { ...saved, status: !hasApi ? 'saved' : liveFailed ? 'offline' : 'waking' },
        )
      })
      .catch(() => {
        if (signal.aborted) return
        savedFailed = true
        setState((current) => (current.source ? current : { ...current, status: hasApi && !liveFailed ? 'loading' : 'failed' }))
      })
    if (hasApi) {
      fetchCatalogue(signal)
        .then((live) => setState({ ...live, status: 'live' }))
        .catch((error) => {
          if (signal.aborted) return
          liveFailed = true
          console.warn('Could not load the catalogue from the API:', error)
          setState((current) => ({ ...current, status: current.source ? 'offline' : savedFailed ? 'failed' : 'loading' }))
        })
    }
    return () => controller.abort()
  }, [attempt])

  const value = useMemo(() => {
    const byId = (list) => Object.fromEntries(list.map((item) => [item.id, item]))
    return {
      ...state,
      ready: Boolean(state.source),
      placeById: byId(state.places),
      districtById: byId(state.districts),
      dynastyById: byId(state.dynasties),
      eraById: byId(state.eras),
      categoryById: byId(state.categories),
      retry: () => setAttempt((n) => n + 1),
    }
  }, [state])

  return <CatalogueContext.Provider value={value}>{children}</CatalogueContext.Provider>
}

export const useCatalogue = () => useContext(CatalogueContext)
