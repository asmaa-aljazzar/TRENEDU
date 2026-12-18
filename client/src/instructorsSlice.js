import { configureStore, createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { allPages } from './api'

export const loadDirectory = createAsyncThunk('instructors/load', async () => {
  const courses = await allPages('/api/courses')
  const profiles = {}
  for (const course of courses) {
    if (!course.instructor) continue
    const { id, name } = course.instructor
    profiles[id] ??= { id, name, courses: [] }
    profiles[id].courses.push(course)
  }
  const ids = Object.values(profiles).sort((a, b) =>
    b.courses.length - a.courses.length || a.name.localeCompare(b.name)).map(profile => profile.id)
  return { ids, profiles, courses }
}, { condition: (_, { getState }) => !['loading', 'ready'].includes(getState().instructors.status) })

const instructorsSlice = createSlice({
  name: 'instructors',
  initialState: { status: 'idle', ids: [], profiles: {}, courses: [], error: null },
  reducers: {},
  extraReducers: builder => builder
    .addCase(loadDirectory.pending, state => { state.status = 'loading'; state.error = null })
    .addCase(loadDirectory.fulfilled, (state, action) => ({ ...state, ...action.payload, status: 'ready' }))
    .addCase(loadDirectory.rejected, (state, action) => {
      state.status = 'error'
      state.error = action.error.message
    }),
})

export const store = configureStore({ reducer: { instructors: instructorsSlice.reducer } })
