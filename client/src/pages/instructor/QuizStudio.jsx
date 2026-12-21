import PagedRecords from "../../components/shared/PagedRecords";
import Dropdown from "../../components/shared/Dropdown";
import { useRef, useState } from 'react'
import FormDialog from '../../components/shared/FormDialog'
import { Link, useSearchParams } from 'react-router-dom'
import { api, learningAiRequestOptions } from '../../services/api'
import { useAsyncAction, useResource } from '../../hooks/useApi'
import { Heading, MutationState, RequestState } from '../../components/shared/ui'
import { assessmentUrl, canEdit, coursePath, tasksPath } from '../../features/assessments/routes'
import { submissionsUrl } from '../../features/submissions/routes'
import { TaskForm } from '../../features/assessments/TaskForm'

export function QuizStudio() {
  const [params, setParams] = useSearchParams()
  const requestedCourseId = params.get('course')
  const courses = useResource(coursePath, true)
  const course = requestedCourseId === null
    ? courses.data?.find(canEdit) ?? courses.data?.[0]
    : courses.data?.find(item => String(item.id) === requestedCourseId)
  const courseId = course ? String(course.id) : requestedCourseId
  const lessons = useResource(courseId && coursePath + '/' + courseId + '/lessons', true)
  const requestedLessonId = params.get('lesson')
  const lesson = requestedLessonId === null
    ? lessons.data?.[0]
    : lessons.data?.find(item => String(item.id) === requestedLessonId)
  const lessonId = lesson ? String(lesson.id) : requestedLessonId
  const path = course && lesson && tasksPath(courseId, lessonId)
  return <>
    <Heading label="Creator’s Studio / Instructor" title="Assignments & quizzes">
      Choose a course and lesson to create or manage its assignments and quizzes.
    </Heading>
    <RequestState resource={courses}>
      <section className="panel form-grid">
        <Dropdown label="Course" value={course?.id ?? ''} onChange={value => setParams(value ? { course: value } : {})}>
          <option value="">Select a course</option>
          {courses.data?.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
        </Dropdown>
        <RequestState resource={lessons} loadingLabel="Loading lessons…" compact><Dropdown label="Lesson" disabled={!course} value={lesson?.id ?? ''} onChange={value =>
            setParams(value ? { course: courseId, lesson: value } : { course: courseId })}>
            <option value="">Select a lesson</option>
            {lessons.data?.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
          </Dropdown></RequestState>
      </section>
    </RequestState>
    {course && lessons.data && lessons.data.length === 0 && <section className="panel" role="status">
      <p>This course has no lessons yet. Add a lesson before creating an assignment or quiz.</p>
      <Link className="button secondary" to={`/instructor/courses?course=${course.id}#course-lessons`}>Add a lesson</Link>
    </section>}
    {path && <LessonTasks key={path} path={path} course={course} lessonId={lessonId} />}
  </>
}

function LessonTasks({ path, course, lessonId }) {
  const tasks = useResource(path, true)
  const [draft, setDraft] = useState(null)
  const [creating, setCreating] = useState(false)
  const triggerRef = useRef(null)
  const reviewUrl = task => assessmentUrl(course.id, lessonId, task)
  return <>
    <GenerateQuiz path={path} onGenerated={quiz => {
      setDraft({ ...quiz, version: (draft?.version ?? 0) + 1 })
      setCreating(true)
    }} />
    <button type="button" ref={triggerRef} onClick={() => setCreating(true)}>Create an assessment</button>
    <FormDialog open={creating} onClose={() => setCreating(false)} title="Create a quiz or assignment" triggerRef={triggerRef}>
      <TaskForm key={draft?.version ?? 0} path={path} draft={draft} showHeading={false} onSaved={() => {
        setDraft(null)
        setCreating(false)
        tasks.reload()
      }} />
    </FormDialog>
    <section className="panel">
      <h2>Lesson assessments</h2>
      <RequestState resource={tasks}>
        {tasks.data?.length ? <PagedRecords items={tasks.data} pageSize={6}>{rows => <ul className="record-list">{rows.map(task =>
          <li key={task.id} className="spread"><div><strong>{task.title}</strong><p>{task.type}</p></div>
            <div className="actions">
              <Link className="button secondary" to={reviewUrl(task.id)}>{canEdit(course) ? 'Review or edit' : 'View'}</Link>
              <Link className="button secondary" to={submissionsUrl(course.id, lessonId, task.id)}>Submissions</Link>
            </div>
          </li>)}</ul>}</PagedRecords> : <p>No assessments for this lesson.</p>}
      </RequestState>
    </section>
  </>
}

function GenerateQuiz({ path, onGenerated }) {
  const mutation = useAsyncAction()
  const premium = useResource('/instructor/premium')
  const access = premium.data
  const remaining = access ? Math.max(0, access.monthly_limit - access.used) : 0
  async function generate(event) {
    event.preventDefault()
    const title = new FormData(event.currentTarget).get('title').trim()
    const draft = await mutation.run(async () =>
      (await api.post(path + '/generate-quiz', { title, preview: true }, learningAiRequestOptions)).data.data)
    if (draft) onGenerated(draft)
    premium.reload()
  }
  return <form className="panel" onSubmit={generate}>
    <h2>Generate questions with AI</h2>
    <RequestState resource={premium} loadingLabel="Checking Premium access…" compact>
      {access && (access.active ? <>
        <p>{remaining} of {access.monthly_limit} AI quiz generations left this month.</p>
        <label>Quiz title<input name="title" required maxLength={255} /></label>
        <button disabled={mutation.pending || remaining === 0}>Generate 5 questions</button>
      </> : <Link className="button secondary" to="/instructor/billing">Get Premium for AI quizzes</Link>)}
    </RequestState>
    <MutationState mutation={mutation} />
  </form>
}
