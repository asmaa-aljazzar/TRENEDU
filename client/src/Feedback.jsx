import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api, useMutation, useResource } from './api'
import { Heading, MutationState, Pagination, RequestState } from './ui'

const base = '/instructor/submissions'
const taskPath = (course, lesson, task) => '/api/instructor/courses/' + course + '/lessons/' + lesson + '/tasks/' + task

export function SubmissionQueue() {
  const { course, lesson, task } = useParams()
  const [page, setPage] = useState(1)
  const scoped = Boolean(task)
  const resource = useResource(scoped ? taskPath(course, lesson, task) + '/submissions?page=' + page
    : '/api/instructor/dashboard')
  const rows = scoped ? resource.data?.data : resource.data?.pending_submissions
  return <>
    <Heading label="Creator’s Studio / Instructor" title="Review student submissions">
      {scoped ? 'Review attempts for this assessment.' : 'Open pending work from your courses.'}
    </Heading>
    <RequestState resource={resource}><section className="panel">
      {rows?.length ? <ul className="record-list">{rows.map(row => {
        const href = base + '/' + (course || row.course_id) + '/' + (lesson || row.lesson_id) + '/' + (task || row.task_id)
        return <li key={row.id} className="spread">
          <div><strong>{row.task_title || 'Student #' + row.student_id}</strong>
            <p>{row.course_title && row.course_title + ' · '}Attempt {row.attempt_number} · {row.status || 'Pending'}</p>
          </div>
          <Link className="button secondary" to={href + '/' + row.id}>Review submission</Link>
        </li>
      })}</ul> : <p>No submissions to review.</p>}
      <Pagination page={page} pageCount={resource.data?.meta?.last_page ?? 1} setPage={setPage} />
    </section></RequestState>
  </>
}

export function GradeSubmission() {
  const { course, lesson, task, submission } = useParams()
  const assessmentPath = taskPath(course, lesson, task)
  const path = assessmentPath + '/submissions/' + submission
  const resource = useResource(path)
  const assessment = useResource(assessmentPath)
  return <>
    <Link to={base + '/' + course + '/' + lesson + '/' + task}>← Assessment submissions</Link>
    <Heading label="Creator’s Studio / Instructor" title="Review student work">{assessment.data?.title}</Heading>
    <RequestState resource={assessment}><RequestState resource={resource}>
      {resource.data && assessment.data && <GradeForm key={path} initial={resource.data} path={path} task={assessment.data} />}
    </RequestState></RequestState>
  </>
}

function GradeForm({ initial, path, task }) {
  const [submission, setSubmission] = useState(initial)
  const [grade, setGrade] = useState(initial.grade ?? initial.ai_suggested_grade ?? '')
  const mutation = useMutation()
  const ai = useMutation()
  const graded = submission.status === 'graded' || submission.grade != null
  const busy = mutation.pending || ai.pending
  const questions = task.questions ?? []
  async function suggest() {
    const updated = await ai.run(async () => (await api.post(path + '/suggest-grade')).data.data)
    if (updated) {
      setSubmission(updated)
      if (updated.ai_suggested_grade != null) setGrade(updated.ai_suggested_grade)
    }
  }
  async function save(event) {
    event.preventDefault()
    const updated = await mutation.run(async () =>
      (await api.patch(path, { grade: Number(grade) })).data.data)
    if (updated) setSubmission(updated)
  }
  return <div className="columns">
    <section className="panel">
      <h2>Submission and rubric</h2>
      <p>Student #{submission.student_id} · Attempt {submission.attempt_number}</p>
      {task.instructions && <><h3>Instructions</h3><p className="preserve">{task.instructions}</p></>}
      {questions.length ? <dl className="answers">{questions.map(question => {
        const answer = submission.answers?.[question.id]
        const choice = question.options?.find(item => item.id === answer)
        const correct = question.options?.find(item => item.id === question.correct_option_id)
        return <div key={question.id}><dt>{question.prompt} ({question.points} pts)</dt>
          <dd className="preserve">{choice?.text || answer || 'No answer'}</dd>
          {correct && <dd>Correct answer · {correct.text}</dd>}
        </div>
      })}</dl> : <p className="preserve">{submission.answers?.text}</p>}
      {/^https?:\/\//i.test(submission.file_url || '') && <p><a href={submission.file_url}
        target="_blank" rel="noreferrer">Open attached work ↗</a></p>}
      {!graded && !submission.file_url && (task.type === 'assignment' || questions.some(question => question.type === 'written')) &&
        <button type="button" disabled={busy} onClick={suggest}>Generate AI suggestion</button>}
      <MutationState mutation={ai} />
    </section>
    <form className="panel" onSubmit={save}>
      <h2>Instructor evaluation</h2>
      {submission.ai_feedback && <div className="feedback">
        <p className="badge draft">AI feedback draft · Instructor only</p>
        <p className="preserve">{submission.ai_feedback}</p>
      </div>}
      {graded ? <p role="status">Final grade · {submission.grade ?? 'Unavailable'}{submission.grade != null && '/100'}</p>
        : <><label>Final grade (%)<input type="number" min="0" max="100" required value={grade}
          onChange={event => setGrade(event.target.value)} /></label>
          <button disabled={busy}>Publish final grade</button></>}
      <MutationState mutation={mutation} success="Final grade saved." />
    </form>
  </div>
}
