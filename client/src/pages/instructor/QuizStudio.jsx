import Dropdown from "../../components/shared/Dropdown";
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { api, learningAiRequestOptions } from '../../services/api'
import { useMutation, useResource } from '../../hooks/useApi'
import { Heading, MutationState, RequestState } from '../../components/shared/ui'
import { assessmentUrl, canEdit, coursePath, tasksPath } from '../../features/assessments/routes'
import { submissionsUrl } from '../../features/submissions/routes'
import { TaskForm } from '../../features/assessments/TaskForm'

export function QuizStudio() {
  const [params, setParams] = useSearchParams()
  const courseId = params.get('course')
  const lessonId = params.get('lesson')
  const courses = useResource(coursePath, true)
  const lessons = useResource(courseId && coursePath + '/' + courseId + '/lessons', true)
  const course = courses.data?.find(item => String(item.id) === courseId)
  const lesson = lessons.data?.find(item => String(item.id) === lessonId)
  const path = course && lesson && tasksPath(courseId, lessonId)
  return <>
    <Heading label="Creator’s Studio / Instructor" title="Quiz studio">
      Create questions manually or generate a draft from your lesson materials.
    </Heading>
    <RequestState resource={courses}>
      <section className="panel form-grid">
        <Dropdown label="Course" value={courseId || ''} onChange={value => setParams(value ? { course: value } : {})}>
          <option value="">Select a course</option>
          {courses.data?.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
        </Dropdown>
        <RequestState resource={lessons} loadingLabel="Loading lessons…" compact><Dropdown label="Lesson" disabled={!course} value={lessonId || ''} onChange={value =>
            setParams(value ? { course: courseId, lesson: value } : { course: courseId })}>
            <option value="">Select a lesson</option>
            {lessons.data?.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
          </Dropdown></RequestState>
      </section>
    </RequestState>
    {path && <LessonTasks key={path} path={path} course={course} lessonId={lessonId} />}
  </>
}

function LessonTasks({ path, course, lessonId }) {
  const tasks = useResource(path, true)
  const reviewUrl = task => assessmentUrl(course.id, lessonId, task)
  return <>
    {canEdit(course) ? <>
      <GenerateQuiz path={path} reviewUrl={reviewUrl} />
      <TaskForm path={path} onSaved={tasks.reload} />
    </> : <p role="status">Assessment editing is available on draft and rejected courses.</p>}
    <section className="panel">
      <h2>Lesson assessments</h2>
      <RequestState resource={tasks}>
        {tasks.data?.length ? <ul className="record-list">{tasks.data.map(task =>
          <li key={task.id} className="spread"><div><strong>{task.title}</strong><p>{task.type}</p></div>
            <div className="actions">
              <Link className="button secondary" to={reviewUrl(task.id)}>{canEdit(course) ? 'Review or edit' : 'View'}</Link>
              <Link className="button secondary" to={submissionsUrl(course.id, lessonId, task.id)}>Submissions</Link>
            </div>
          </li>)}</ul> : <p>No assessments for this lesson.</p>}
      </RequestState>
    </section>
  </>
}

function GenerateQuiz({ path, reviewUrl }) {
  const mutation = useMutation()
  const navigate = useNavigate()
  async function generate(event) {
    event.preventDefault()
    const values = new FormData(event.currentTarget)
    const payload = { title: values.get('title').trim(), question_count: Number(values.get('count')) }
    const sourceText = values.get('source').trim()
    if (sourceText) payload.source_text = sourceText
    const draft = await mutation.run(async () =>
      (await api.post(path + '/generate-quiz', payload, learningAiRequestOptions)).data.data)
    if (draft) navigate(reviewUrl(draft.id))
  }
  return <form className="panel" onSubmit={generate}>
    <h2>Generate questions with AI</h2>
    <label>Quiz title<input name="title" required maxLength={255} /></label>
    <div className="form-grid">
      <label>Source material<textarea name="source" maxLength={12000} placeholder="Use the lesson material or paste your notes" /></label>
      <Dropdown label="Questions" name="count" defaultValue="5">{Array.from({ length: 10 }, (_, i) =>
        <option key={i} value={i + 1}>{i + 1} {i === 0 ? 'question' : 'questions'}</option>)}</Dropdown>
    </div>
    <MutationState mutation={mutation} />
    <button disabled={mutation.pending}>Generate draft</button>
  </form>
}
