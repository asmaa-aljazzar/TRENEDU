import { Provider } from 'react-redux'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { store } from './instructorsSlice'
import { CatalogEntry, CourseEntry, Directory, Home, PublicLayout, PublicProfile } from './PublicPages'
import { InstructorProfile, Login, Studio } from './InstructorPages'
import { Assessment, QuizStudio } from './QuizStudio'
import { GradeSubmission, SubmissionQueue } from './Feedback'

export default function App() {
  return <Provider store={store}><BrowserRouter><Routes>
    <Route element={<PublicLayout />}>
      <Route index element={<Home />} />
      <Route path="instructors" element={<Directory />} />
      <Route path="instructors/:id" element={<PublicProfile />} />
      <Route path="courses" element={<CatalogEntry />} />
      <Route path="courses/:slug" element={<CourseEntry />} />
      <Route path="login" element={<Login />} />
      <Route path="*" element={<div className="container"><h1>Page not found</h1></div>} />
    </Route>
    <Route path="instructor" element={<Studio />}>
      <Route index element={<InstructorProfile />} />
      <Route path="profile" element={<InstructorProfile />} />
      <Route path="quizzes" element={<QuizStudio />} />
      <Route path="quizzes/:course/:lesson/:task" element={<Assessment />} />
      <Route path="submissions" element={<SubmissionQueue />} />
      <Route path="submissions/:course/:lesson/:task" element={<SubmissionQueue />} />
      <Route path="submissions/:course/:lesson/:task/:submission" element={<GradeSubmission />} />
    </Route>
  </Routes></BrowserRouter></Provider>
}
