import { Link } from "react-router-dom";
import LessonMetadata from "./LessonMetadata";
import LessonCompletedBadge from "./LessonCompletedBadge";

function LessonRow({ lesson }) {
  return <>
    <span className="grid min-h-8 min-w-8 place-items-center rounded-[var(--control-radius)] bg-[var(--canvas)] px-[.3rem] font-bold text-[var(--wine)]" aria-hidden="true">{lesson.position}</span>
    <span className="break-words">
      <span className="flex flex-wrap items-center gap-x-[.55rem] gap-y-1">
        <strong>{lesson.title}</strong>
        {lesson.is_completed && <LessonCompletedBadge />}
      </span>
      <LessonMetadata lesson={lesson} />
    </span>
    {lesson.path
      ? <span className="text-[var(--wine)]" aria-hidden="true">→</span>
      : <span className="text-xs font-bold text-[var(--muted)]">Locked</span>}
  </>;
}

export default function CourseLessonLinks({ lessons, className = "" }) {
  return (
    <ol className={`m-0 grid list-none gap-[.55rem] p-0 ${className}`.trim()} role="list">
      {lessons.map((lesson) => (
        <li key={lesson.id ?? lesson.position} value={lesson.position}>
          {lesson.path
            ? <Link className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-[.8rem] rounded-[var(--control-radius)] border border-[var(--line)] bg-[var(--paper)] px-4 py-[.85rem] text-[var(--ink)] no-underline hover:border-[var(--wine)] hover:bg-[var(--selected)] focus-visible:border-[var(--wine)] focus-visible:bg-[var(--selected)]" to={lesson.path}><LessonRow lesson={lesson} /></Link>
            : <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-[.8rem] rounded-[var(--control-radius)] border border-[var(--line)] bg-[var(--paper)] px-4 py-[.85rem] text-[var(--ink)]"><LessonRow lesson={lesson} /></div>}
        </li>
      ))}
    </ol>
  );
}
