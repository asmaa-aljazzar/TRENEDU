import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { allPages } from '../../../services/api'

export const loadDirectory = createAsyncThunk('instructors/load', async () => {
  return allPages('/instructors')
}, { condition: (_, { getState }) => !['loading', 'ready'].includes(getState().instructors.status) })

const instructorsSlice = createSlice({
  name: 'instructors',
  initialState: { status: 'idle', profiles: [], error: null },
  reducers: {},
  extraReducers: builder => builder
    .addCase(loadDirectory.pending, state => { state.status = 'loading'; state.error = null })
    .addCase(loadDirectory.fulfilled, (state, action) => {
      state.profiles = action.payload
      state.status = 'ready'
    })
    .addCase(loadDirectory.rejected, (state, action) => {
      state.status = 'error'
      state.error = action.error.message
    }),
})

export default instructorsSlice.reducer
