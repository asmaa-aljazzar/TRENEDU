import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { api, useMutation, useResource } from './api'
import { Heading, MutationState, RequestState } from './ui'

const coursePath = '/api/instructor/courses'
const quizPath = '/instructor/quizzes'
const canEdit = course => ['draft', 'rejected'].includes(course?.status)
const option = () => ({ id: crypto.randomUUID(), text: '' })

function newQuestion() {
  const options = [option(), option()]
  return { id: crypto.randomUUID(), prompt: '', type: 'multiple_choice', points: 1,
    options, correct_option_id: options[0].id }
}

export function QuizStudio() {
  const [params, setParams] = useSearchParams()
  const courseId = params.get('course')
  const lessonId = params.get('lesson')
  const courses = useResource(coursePath, true)
  const lessons = useResource(courseId && coursePath + '/' + courseId + '/lessons', true)
  const course = courses.data?.find(item => String(item.id) === courseId)
  const lesson = lessons.data?.find(item => String(item.id) === lessonId)
  const path = course && lesson && coursePath + '/' + courseId + '/lessons/' + lessonId + '/tasks'
  return <>
    <Heading label="Creator’s Studio / Instructor" title="Quiz studio">
      Create questions manually or generate a draft from your lesson materials.
    </Heading>
    <RequestState resource={courses}>
      <section className="panel form-grid">
        <label>Course<select value={courseId || ''} onChange={event => setParams(event.target.value ? { course: event.target.value } : {})}>
          <option value="">Select a course</option>
          {courses.data?.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
        </select></label>
        <RequestState resource={lessons}><label>Lesson
          <select disabled={!course} value={lessonId || ''} onChange={event =>
            setParams(event.target.value ? { course: courseId, lesson: event.target.value } : { course: courseId })}>
            <option value="">Select a lesson</option>
            {lessons.data?.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
          </select>
        </label></RequestState>
      </section>
    </RequestState>
    {path && <LessonTasks key={path} path={path} course={course} lessonId={lessonId} />}
  </>
}

function LessonTasks({ path, course, lessonId }) {
  const tasks = useResource(path, true)
  const href = quizPath + '/' + course.id + '/' + lessonId
  return <>
    {canEdit(course) ? <>
      <GenerateQuiz path={path} href={href} />
      <TaskForm path={path} onSaved={tasks.reload} />
    </> : <p role="status">Assessment editing is available on draft and rejected courses.</p>}
    <section className="panel">
      <h2>Lesson assessments</h2>
      <RequestState resource={tasks}>
        {tasks.data?.length ? <ul className="record-list">{tasks.data.map(task =>
          <li key={task.id} className="spread"><div><strong>{task.title}</strong><p>{task.type}</p></div>
            <div className="actions">
              <Link className="button secondary" to={href + '/' + task.id}>{canEdit(course) ? 'Review or edit' : 'View'}</Link>
              <Link to={'/instructor/submissions/' + course.id + '/' + lessonId + '/' + task.id}>Submissions</Link>
            </div>
          </li>)}</ul> : <p>No assessments for this lesson.</p>}
      </RequestState>
    </section>
  </>
}

function GenerateQuiz({ path, href }) {
  const mutation = useMutation()
  const navigate = useNavigate()
  async function generate(event) {
    event.preventDefault()
    const values = new FormData(event.currentTarget)
    const payload = { title: values.get('title').trim(), question_count: Number(values.get('count')) }
    const sourceText = values.get('source').trim()
    if (sourceText) payload.source_text = sourceText
    const draft = await mutation.run(async () => (await api.post(path + '/generate-quiz', payload)).data.data)
    if (draft) navigate(href + '/' + draft.id)
  }
  return <form className="panel" onSubmit={generate}>
    <h2>Generate questions with AI</h2>
    <label>Quiz title<input name="title" required maxLength={255} /></label>
    <div className="form-grid">
      <label>Source material<textarea name="source" maxLength={12000} placeholder="Use the lesson material or paste your notes" /></label>
      <label>Questions<select name="count" defaultValue="5">{Array.from({ length: 10 }, (_, i) =>
        <option key={i} value={i + 1}>{i + 1} {i === 0 ? 'question' : 'questions'}</option>)}</select></label>
    </div>
    <MutationState mutation={mutation} />
    <button disabled={mutation.pending}>Generate draft</button>
  </form>
}

export function Assessment() {
  const { course, lesson, task } = useParams()
  const courseResource = useResource(coursePath + '/' + course)
  const path = coursePath + '/' + course + '/lessons/' + lesson + '/tasks'
  const resource = useResource(path + '/' + task)
  return <>
    <Link to={quizPath + '?course=' + course + '&lesson=' + lesson}>← Quiz studio</Link>
    <RequestState resource={courseResource}><RequestState resource={resource}>
      {resource.data && <>
        <Heading label="Creator’s Studio / Instructor" title={resource.data.is_ai_generated ? 'Review generated quiz' : resource.data.title}>
          Check the wording and correct answers before saving.
        </Heading>
        <TaskForm key={task} path={path} task={resource.data} readOnly={!canEdit(courseResource.data)} />
      </>}
    </RequestState></RequestState>
  </>
}

function TaskForm({ path, task, readOnly, onSaved }) {
  const [type, setType] = useState(task?.type || 'quiz')
  const [questions, setQuestions] = useState(() => task?.questions?.length ? task.questions : [newQuestion()])
  const [formVersion, setFormVersion] = useState(0)
  const mutation = useMutation()
  const prefix = task ? 'edit-' + task.id : 'new-task'
  function updateQuestion(id, change) {
    setQuestions(current => current.map(question => question.id === id ? { ...question, ...change } : question))
  }
  async function save(event) {
    event.preventDefault()
    const values = new FormData(event.currentTarget)
    const payload = { type, title: values.get('title').trim(), instructions: values.get('instructions').trim() || null,
      pass_score: Number(values.get('pass_score')), questions: type === 'quiz' ? questions.map(question => {
        const base = { id: question.id, type: question.type, prompt: question.prompt.trim(), points: question.points }
        return question.type === 'written' ? base : { ...base, correct_option_id: question.correct_option_id,
          options: question.options.map(item => ({ ...item, text: item.text.trim() })) }
      }) : null }
    const saved = await mutation.run(async () => (await (task
      ? api.patch(path + '/' + task.id, payload)
      : api.post(path, payload))).data.data)
    if (saved && !task) {
      setType('quiz')
      setQuestions([newQuestion()])
      setFormVersion(value => value + 1)
      onSaved(saved)
    }
  }
  return <form className="panel" onSubmit={save}>
    <h2>{task ? 'Assessment details' : 'Create a quiz or assignment'}</h2>
    {task?.is_ai_generated && <p className="badge draft">AI-generated · Review questions and answer keys</p>}
    <fieldset key={formVersion} disabled={readOnly || mutation.pending}>
      <div className="form-grid">
        <label>Title<input name="title" defaultValue={task?.title} required maxLength={255} /></label>
        <label>Type<select value={type} onChange={event => setType(event.target.value)}>
          <option value="quiz">Quiz</option><option value="assignment">Assignment</option>
        </select></label>
      </div>
      <label>Instructions<textarea name="instructions" defaultValue={task?.instructions || ''} maxLength={10000} /></label>
      <label>Pass score (%)<input type="number" name="pass_score" min="0" max="100" required defaultValue={task?.pass_score ?? 60} /></label>
      {type === 'quiz' && <>
        {questions.map((question, index) => <QuestionEditor key={question.id} question={question} index={index} prefix={prefix}
          patch={change => updateQuestion(question.id, change)}
          remove={questions.length > 1 ? () => setQuestions(items => items.filter(item => item.id !== question.id)) : null} />)}
        <button className="secondary" type="button" disabled={questions.length >= 100}
          onClick={() => setQuestions(items => [...items, newQuestion()])}>Add question</button>
      </>}
      {!readOnly && <div className="actions"><button>{task ? 'Save reviewed assessment' : 'Save assessment'}</button></div>}
    </fieldset>
    <MutationState mutation={mutation} success="Assessment saved." />
  </form>
}

function QuestionEditor({ question, index, patch, remove, prefix }) {
  const options = question.options || []
  return <fieldset className="question">
    <legend>Question {index + 1}</legend>
    <label>Question<input value={question.prompt} required onChange={event => patch({ prompt: event.target.value })} /></label>
    <div className="form-grid">
      <label>Answer type<select value={question.type} onChange={event => {
        const nextOptions = options.length >= 2 ? options : [option(), option()]
        patch({ type: event.target.value, options: nextOptions, correct_option_id: question.correct_option_id || nextOptions[0].id })
      }}><option value="multiple_choice">Multiple choice</option><option value="written">Written</option></select></label>
      <label>Points<input type="number" min="1" max="100" required value={question.points}
        onChange={event => patch({ points: event.target.value === '' ? '' : Number(event.target.value) })} /></label>
    </div>
    {question.type === 'multiple_choice' && <>
      <p>Select the correct answer.</p>
      {options.map((item, n) => <div key={item.id} className={'choice ' + (question.correct_option_id === item.id ? 'selected' : '')}>
        <input aria-label={'Mark choice ' + (n + 1) + ' correct'} type="radio" name={prefix + question.id}
          checked={question.correct_option_id === item.id} onChange={() => patch({ correct_option_id: item.id })} />
        <input aria-label={'Choice ' + (n + 1)} required value={item.text} onChange={event =>
          patch({ options: options.map(choice => choice.id === item.id ? { ...choice, text: event.target.value } : choice) })} />
        {options.length > 2 && <button type="button" className="secondary" onClick={() => {
          const remaining = options.filter(choice => choice.id !== item.id)
          patch({ options: remaining, correct_option_id: item.id === question.correct_option_id ? remaining[0].id : question.correct_option_id })
        }}>Remove choice</button>}
      </div>)}
      <button type="button" className="secondary" disabled={options.length >= 10}
        onClick={() => patch({ options: [...options, option()] })}>Add choice</button>
    </>}
    {remove && <button type="button" className="secondary remove" onClick={remove}>Remove question</button>}
  </fieldset>
}
