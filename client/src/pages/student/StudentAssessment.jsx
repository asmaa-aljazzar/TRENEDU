import { useEffect, useId, useState } from "react";
import { Link, useLocation, useOutletContext, useParams } from "react-router-dom";
import { Heading, MutationState, RequestState } from "../../components/shared/ui";
import { isVerificationRequired } from "../../features/student/studentVerification";
import { useAsyncAction, useResource } from "../../hooks/useApi";
import { api, authApi, learningAiRequestOptions } from "../../services/api";
import { assessmentStyles as styles } from "./assessmentStyles";

function attemptLabel(attempt, quiz) {
  if (attempt.grade === null) return "Awaiting grading";
  return quiz ? `${attempt.grade}% · ${attempt.passed ? "Passed" : "Below the pass score"}` : `${attempt.grade}%`;
}

function QuizPractice({ practice }) {
  const [choice, setChoice] = useState(null);
  const [checked, setChecked] = useState(false);
  const name = useId();
  const correct = Number(practice.correct_index);

  return <fieldset className={styles.practice}>
    <legend>Practice question · Not graded</legend>
    <p>{practice.prompt}</p>
    {practice.options.map((option, index) => <label className={styles.choice} key={option}>
      <input type="radio" name={name} checked={choice === index} onChange={() => {
        setChoice(index);
        setChecked(false);
      }} /> {option}
    </label>)}
    <button type="button" className="secondary" disabled={choice === null} onClick={() => setChecked(true)}>Check practice answer</button>
    {checked && <p role="status">{choice === correct ? "Correct." : "Try another answer."}</p>}
  </fieldset>;
}

function MissedQuestion({ question, attempt, path }) {
  const [feedback, setFeedback] = useState(null);
  const mutation = useAsyncAction();
  const selected = question.options.find(option => option.id === attempt.answers?.[question.id]);

  async function explain() {
    const result = await mutation.run(async () => {
      await authApi.get("/sanctum/csrf-cookie");
      const { data } = await api.post(`${path}/submissions/${attempt.id}/explain`,
        { question_id: question.id }, learningAiRequestOptions);
      return data.data;
    });
    if (result) setFeedback(result);
  }

  return <li className={`${styles.card} [&>button]:mt-3`}>
    <p className="m-0"><strong>{question.prompt}</strong></p>
    {selected && <p className={styles.meta}>Your answer: {selected.text}</p>}
    {feedback ? <div className={`${styles.stack} mt-3 [&>p]:m-0`}>
      <p><strong>AI explanation:</strong> {feedback.explanation}</p>
      <p><strong>Review tip:</strong> {feedback.review_tip}</p>
      <QuizPractice practice={feedback.practice} />
    </div> : <button type="button" className="secondary" disabled={mutation.pending} onClick={explain}>
      {mutation.pending ? "Preparing explanation…" : "Explain my answer"}
    </button>}
    <MutationState mutation={mutation} />
  </li>;
}

function AttemptFeedback({ task, attempt, path }) {
  const missed = new Set(attempt.missed_question_ids ?? []);
  const questions = task.questions.filter(question => missed.has(question.id));
  if (questions.length === 0) return null;

  return <div className={`assessment-review ${styles.stack} [&_h3]:m-0 [&_h3]:text-[1.1rem]`}>
    <h3>Questions to review</h3>
    <ul className={styles.grid}>{questions.map(question => <MissedQuestion key={question.id} question={question} attempt={attempt} path={path} />)}</ul>
  </div>;
}

export default function StudentAssessment() {
  const { taskId } = useParams();
  const { courseId, lessonId, lessonPath } = useOutletContext();
  const path = `/student/courses/${courseId}/lessons/${lessonId}/tasks/${taskId}`;
  const task = useResource(path);
  const { pathname, state } = useLocation();

  return <main className={`container narrow break-words [&_.heading]:mt-5 ${task.data?.type === "quiz" ? "max-w-[56rem]" : "max-w-[39rem]"}`}>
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

function SubmittedResponse({ task, attempt }) {
  const answers = attempt.answers ?? {};
  return <section className="assessment-card [&_p]:whitespace-pre-wrap [&_dd]:whitespace-pre-wrap [overflow-wrap:anywhere]">
    <h3>Submitted response</h3>
    {task.type === "quiz" ? <dl>{task.questions.map(question => {
      const answer = answers[question.id];
      const display = question.options?.find(option => option.id === answer)?.text ?? answer;
      return <div key={question.id}><dt>{question.prompt}</dt><dd>{display || "—"}</dd></div>;
    })}</dl> : answers.text && <p>{answers.text}</p>}
    {/^https?:\/\//i.test(attempt.file_url ?? "") && <a href={attempt.file_url} target="_blank" rel="noreferrer">Open submitted file</a>}
  </section>;
}

function Assessment({ task, path }) {
  const submissions = useResource(path + "/submissions", true);
  const mutation = useAsyncAction();
  const [now, setNow] = useState(() => Date.now());
  const quiz = task.type === "quiz";
  const attempts = submissions.data?.toReversed() ?? [];
  const [latest, ...older] = attempts;
  const deadline = new Date(task.due_at ?? "").getTime();
  const closed = deadline <= now;

  useEffect(() => {
    if (!Number.isFinite(deadline) || closed) return;
    const timer = setTimeout(() => setNow(Date.now()), Math.min(2147483647, Math.max(0, deadline - Date.now())));
    return () => clearTimeout(timer);
  }, [closed, deadline, now]);

  const canSubmit = Boolean(submissions.data) && !submissions.loading && !submissions.error &&
    !closed && (latest?.attempt_number ?? 0) < 4294967295;

  async function submit(event) {
    event.preventDefault();
    if (!canSubmit || deadline <= Date.now()) return;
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
    <section className={styles.stack} aria-label={quiz ? "Quiz results" : "Submission results"}>
      <RequestState resource={submissions}>
        {latest ? <>
          <div className={`${styles.card} ${styles.result}`} aria-live="polite">
            <div>
              <h2>{quiz ? "Latest quiz result" : "Latest submission"}</h2>
              <p className={styles.meta}>Attempt {latest.attempt_number}</p>
            </div>
            <strong className={styles.score} data-result={latest.grade === null ? "pending" : latest.passed ? "passed" : "review"}>
              {attemptLabel(latest, quiz)}
            </strong>
          </div>
          <SubmittedResponse task={task} attempt={latest} />
          {quiz && <AttemptFeedback key={latest.id} task={task} attempt={latest} path={path} />}
          {older.length > 0 && <details className={`${styles.card} [&_summary]:cursor-pointer [&_summary]:text-[.9rem] [&_summary]:font-bold [&_summary]:text-[var(--wine)]`}>
            <summary>View attempt history ({older.length})</summary>
            <ol className="mt-3 grid list-none gap-[.65rem] p-0">{older.map(attempt => <li className={`${styles.card} bg-[var(--canvas)] [&>p]:m-0 [&_.assessment-review]:mt-3`} key={attempt.id}>
              <p>Attempt {attempt.attempt_number} · {attemptLabel(attempt, quiz)}</p>
              <SubmittedResponse task={task} attempt={attempt} />
              {quiz && <AttemptFeedback task={task} attempt={attempt} path={path} />}
            </li>)}</ol>
          </details>}
        </> : <div className={`${styles.card} ${styles.result}`}>
          <h2>{quiz ? "Quiz results" : "Submission results"}</h2>
          <p className={styles.meta}>No attempts yet.</p>
        </div>}
      </RequestState>
    </section>
    {closed ? <p>The submission deadline has passed.</p> : latest?.attempt_number >= 4294967295 ? <p>No further attempts are available.</p> : quiz && task.questions.length === 0 ? <p>This quiz has no questions.</p> :
      canSubmit && <form className={quiz ? "mt-5" : "panel mt-5"} onSubmit={submit}>
        <fieldset className="[&_legend]:px-0" disabled={mutation.pending}>
          <legend>{quiz ? "Answer every question" : "Provide a written response or a file URL"}</legend>
          {quiz ? <div className={`${styles.grid} mt-[.65rem] mb-[.85rem]`}>
            {task.questions.map(question => <div className={styles.card} key={question.id}>
              <fieldset className="[&_legend]:px-0 [&_.choice:first-of-type]:mt-[.55rem]">
                <legend>{question.prompt}</legend>
                {question.type === "multiple_choice"
                  ? question.options.map(option => <label className={styles.choice} key={option.id}>
                    <input type="radio" name={`answer-${question.id}`} value={option.id} required /> {option.text}
                  </label>)
                  : <label>Answer<textarea name={`answer-${question.id}`} maxLength={20000} required /></label>}
              </fieldset>
            </div>)}
          </div> : <>
            <label>Written response<textarea name="answer-text" maxLength={20000} /></label>
            <label>File URL<input name="file_url" type="url" maxLength={2048} /></label>
          </>}
        </fieldset>
        <button disabled={mutation.pending}>{latest ? "Resubmit" : "Submit"} {task.type}</button>
        <MutationState mutation={mutation} />
      </form>}
  </>;
}
