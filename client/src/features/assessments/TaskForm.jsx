import { useState } from 'react'
import { api } from '../../services/api'
import { useMutation } from '../../hooks/useApi'
import { MutationState } from '../../components/shared/ui'

const option = () => ({ id: crypto.randomUUID(), text: '' })

function newQuestion() {
  const options = [option(), option()]
  return { id: crypto.randomUUID(), prompt: '', type: 'multiple_choice', points: 1,
    options, correct_option_id: options[0].id }
}

export function TaskForm({ path, task, readOnly, onSaved, onDeleted }) {
  const [type, setType] = useState(task?.type || 'quiz')
  const [questions, setQuestions] = useState(() => task?.questions?.length ? task.questions : [newQuestion()])
  const [formVersion, setFormVersion] = useState(0)
  const mutation = useMutation()
  const deletion = useMutation()
  const [confirmDelete, setConfirmDelete] = useState(false)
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
  async function deleteAssessment() {
    const response = await deletion.run(() => api.delete(path + '/' + task.id))
    if (response) onDeleted()
  }
  return <form className="panel" onSubmit={save}>
    <h2>{task ? 'Assessment details' : 'Create a quiz or assignment'}</h2>
    {task?.is_ai_generated && <p className="badge draft">AI-generated · Review questions and answer keys</p>}
    <fieldset key={formVersion} disabled={readOnly || mutation.pending || confirmDelete}>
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
    {task && !readOnly && (confirmDelete ? <>
      <p>Delete this assessment?</p>
      <div className="actions">
        <button type="button" className="secondary" disabled={deletion.pending}
          onClick={() => setConfirmDelete(false)}>Cancel</button>
        <button type="button" disabled={deletion.pending} onClick={deleteAssessment}>Confirm deletion</button>
      </div>
      <MutationState mutation={deletion} />
    </> : <button type="button" className="secondary" disabled={mutation.pending}
      onClick={() => setConfirmDelete(true)}>Delete assessment</button>)}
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
