import { useEffect, useState } from 'react'

/** Runs an async loader when its key changes. Returns { data, error, loading }. */
export default function useLoad(loader, key) {
  const [state, setState] = useState({ data: null, error: null, loading: true, key: null })
  useEffect(() => {
    if (key == null) return undefined
    const controller = new AbortController()
    setState((current) => ({ data: current.key === key ? current.data : null, error: null, loading: true, key }))
    loader(controller.signal)
      .then((data) => setState({ data, error: null, loading: false, key }))
      .catch((error) => !controller.signal.aborted && setState({ data: null, error, loading: false, key }))
    return () => controller.abort()
    // The loader is recreated on every render; the key says when it really changed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
  return state
}
