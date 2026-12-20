import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { loadDirectory } from '../../app/store/slices/instructorsSlice'

export function useDirectory() {
  const dispatch = useDispatch()
  const directory = useSelector(state => state.instructors)
  useEffect(() => { dispatch(loadDirectory()) }, [dispatch])
  return { ...directory, loading: ['idle', 'loading'].includes(directory.status),
    error: directory.error && new Error(directory.error), reload: () => dispatch(loadDirectory()) }
}
