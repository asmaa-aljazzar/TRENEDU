import { useState } from "react";
import { Link, useLocation, useOutletContext, useParams } from "react-router-dom";
import { Heading, MutationState, RequestState } from "../../components/shared/ui";
import { isVerificationRequired } from "../../features/student/studentVerification";
import { useMutation, useResource } from "../../hooks/useApi";
import { api, authApi } from "../../services/api";

export default function StudentAssessment() {
  const { taskId } = useParams();
  const { courseId, lessonId, lessonPath } = useOutletContext();
  const path = `/student/courses/${courseId}/lessons/${lessonId}/tasks/${taskId}`;
  const task = useResource(path);
  const { pathname, state } = useLocation();

  return <main className="container narrow">
    <div className="actions">
      <Link className="button secondary" to={lessonPath}>← Back to lesson</Link>
      {typeof state?.assignmentsSearch === "string" && <Link className="button secondary"
        to={{ pathname: "/student/assignments", search: state.assignmentsSearch }}>Back to assignments</Link>}
    </div>
    {task.error?.response?.status === 401 ? <p><Link className="button secondary" to="/login" state={{ from: pathname }}>Log in to open this assessment</Link></p>
      : isVerificationRequired(task.error) ? <p><Link className="button secondary" to="/verify-email" state={{ from: pathname }}>Verify your email</Link></p>
        : <RequestState resource={task}>
          {task.data && <Assessment key={path} task={task.data} path={path} />}
        </RequestState>}
  </main>;
}

function Assessment({ task, path }) {
  const submissions = useResource(path + "/submissions", true);
  const mutation = useMutation();
  const [openedAt] = useState(() => Date.now());
  const quiz = task.type === "quiz";
  const closed = task.due_at && new Date(task.due_at).getTime() <= openedAt;

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const answers = quiz
      ? Object.fromEntries(task.questions.map(({ id }) => [id, fields.get(`answer-${id}`).trim()]))
      : { text: fields.get("answer-text").trim() };
    const payload = quiz ? { answers } : {
      answers: answers.text ? answers : {},
      file_url: fields.get("file_url").trim() || null,
    };

    const saved = await mutation.run(async () => {
      await authApi.get("/sanctum/csrf-cookie");
      const { data } = await api.post(path + "/submissions", payload);
      return data.data;
    }, "Assessment submitted.");
    if (saved) {
      form.reset();
      submissions.reload();
    }
  }

  return <>
    <Heading label={quiz ? "Quiz" : "Assignment"} title={task.title}>{task.instructions}</Heading>
    {task.due_at && <p>Due <time dateTime={task.due_at}>{new Date(task.due_at).toLocaleString()}</time></p>}
    <section className="panel" aria-labelledby="submission-history">
      <h2 id="submission-history">Your attempts</h2>
      <RequestState resource={submissions}>
        {submissions.data?.length ? <ul>
          {submissions.data.toReversed().map((attempt) => <li key={attempt.id}>
            Attempt {attempt.attempt_number} · {attempt.grade === null ? "Awaiting grading" :
              `${attempt.grade}% · ${attempt.passed ? "Passed" : "Below the pass score"}`}
          </li>)}
        </ul> : <p>No attempts yet.</p>}
      </RequestState>
    </section>
    {closed ? <p>The submission deadline has passed.</p> : quiz && task.questions.length === 0 ? <p>This quiz has no questions.</p> :
      <form className="panel" onSubmit={submit}>
        <fieldset disabled={mutation.pending}>
          <legend>{quiz ? "Answer every question" : "Provide a written response or a file URL"}</legend>
          {quiz ? task.questions.map((question) => <fieldset key={question.id}>
            <legend>{question.prompt}</legend>
            {question.type === "multiple_choice"
              ? question.options.map((option) => <label className="choice" key={option.id}>
                <input type="radio" name={`answer-${question.id}`} value={option.id} required /> {option.text}
              </label>)
              : <label>Answer<textarea name={`answer-${question.id}`} maxLength={20000} required /></label>}
          </fieldset>) : <>
            <label>Written response<textarea name="answer-text" maxLength={20000} /></label>
            <label>File URL<input name="file_url" type="url" maxLength={2048} /></label>
          </>}
        </fieldset>
        <button disabled={mutation.pending}>Submit {task.type}</button>
        <MutationState mutation={mutation} />
      </form>}
  </>;
}
