import { useCallback, useEffect, useState } from 'react'
import { nanoid } from '@reduxjs/toolkit'
import { useDispatch } from 'react-redux'
import { showToast } from '../app/store/slices/toastSlice'
import { allPages, api } from '../services/api'
// Handles an action such as saving or logging in.
// Gives the component run, pending, and error, and can show a success toast.
export function useAsyncAction() {
  const dispatch = useDispatch()
  const [status, setStatus] = useState({})

  async function run(action, successMessage) {
    setStatus({ pending: true })
    try {
      const value = await action()
      setStatus({})
      if (successMessage) dispatch(showToast({ id: nanoid(), message: successMessage }))
      return value
    } catch (error) {
      setStatus({ error })
    }
  }
  return { ...status, run }
}

//? A custom hook is a JavaScript function
// that uses React hooks to package behavior we need in several components.
// Its name starts with use



// loads data.
// Gives the component data, loading, error, and reload.
// Cancels an old request when the component leaves or the path changes.
export function useResource(path, collection = false, refreshKey) {
  const [state, setState] = useState({})
  const [revision, setRevision] = useState(0)
  const reload = useCallback(() => setRevision(value => value + 1), [])

  useEffect(() => {
    if (!path) return
    const controller = new AbortController()
    const request = collection
      ? allPages(path, controller.signal).then(data => ({ data }))
      : api.get(path, { signal: controller.signal }).then(({ data }) => ({
          data: data.data ?? data,
          meta: data.meta,
        }))
    request.then(result => {
      if (!controller.signal.aborted) setState({ path, revision, refreshKey, ...result })
    }).catch(error => {
      if (!controller.signal.aborted) setState({ path, revision, refreshKey, error })
    })
    return () => controller.abort()
  }, [path, collection, revision, refreshKey])

  return {
    ...(state.path === path && state.revision === revision && state.refreshKey === refreshKey ? state : { loading: Boolean(path) }),
    reload,
  }
}
