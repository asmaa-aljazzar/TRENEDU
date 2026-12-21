import PagedRecords from "../../components/shared/PagedRecords";
import { Link, useOutletContext } from "react-router-dom";
import { RequestState } from "../../components/shared/ui";
import StudentDataState from "../../components/student/StudentDataState/StudentDataState";
import { CourseCover } from "../../features/courses/CourseCover";
import useStudentData from "../../features/student/useStudentData";
import { readActiveEnrollments } from "./studentCourseData";

function EnrolledCourseCard({ course, progress }) {
  const total = progress?.total_lessons ?? 0;
  const completed = progress?.completed_lessons ?? 0;
  const percent = total ? Math.round(100 * completed / total) : 0;
  const isComplete = total > 0 && completed >= total;
  const status = isComplete ? "Completed" : completed > 0 ? "In progress" : "Not started";
  const action = isComplete ? "Revisit course" : completed > 0 ? "Continue course" : "Open course";

  return (
    <article className="grid min-w-0 grid-rows-[auto_1fr] rounded-2xl border border-[var(--line)] bg-[var(--paper)] shadow-[0_3px_12px_rgb(45_18_32_/_5%)]">
      <div className="grid aspect-video place-items-center overflow-hidden rounded-t-[calc(1rem-1px)] bg-[var(--sand)] text-[2.75rem] text-[var(--wine)]">
        {course.cover_url ? <CourseCover course={course} className="mb-0! h-full rounded-none!" /> : <span aria-hidden="true">⛶</span>}
      </div>
      <div className="flex flex-col items-start p-[clamp(1rem,2vw,1.35rem)]">
        {course.category_name && <p className="mb-[.35rem] text-xs font-bold uppercase tracking-[.06em] text-[var(--wine)]">{course.category_name}</p>}
        <h2 className="mb-4 break-words text-[clamp(1.2rem,1.8vw,1.5rem)] leading-[1.2]">{course.title}</h2>
        {progress && (
          <div className="mt-auto w-full border-t border-[var(--line)] pt-[.85rem] pb-4 [&_progress]:my-[.65rem_.4rem] [&_progress]:block [&_progress]:h-[.45rem] [&_progress]:w-full [&_progress]:accent-[var(--wine)] [&_p]:m-0 [&_p]:text-[.82rem]">
            {total > 0 ? (
              <>
                <div className="flex items-center justify-between gap-2 text-[.82rem]">
                  <span className="rounded-full bg-[var(--canvas)] px-[.6rem] py-[.2rem] font-bold text-[var(--wine)] data-[complete=true]:bg-[var(--success-surface)] data-[complete=true]:text-[var(--success)]" data-complete={isComplete}>{status}</span>
                  <strong aria-hidden="true">{percent}%</strong>
                </div>
                <progress value={completed} max={total} aria-label={`Progress in ${course.title}`} />
                <p>{completed} of {total} {total === 1 ? "lesson" : "lessons"} completed</p>
              </>
            ) : <p>No lessons available yet</p>}
          </div>
        )}
        <Link className="button mt-auto gap-[.65rem]" to={`/student/browse/${encodeURIComponent(course.slug)}`}
          state={{ fromMyCourses: true }} aria-label={`${action} – ${course.title}`}>
          {action}<span aria-hidden="true">→</span>
        </Link>
        {percent === 100 && <Link className="button secondary mt-2" to={`/student/courses/${course.id}/certificate`}>
          View certificate
        </Link>}
      </div>
    </article>
  );
}

export default function MyCourses() {
  const { profile } = useOutletContext();
  const instructor = profile.role === "instructor";
  const { data: enrollments, error, retry } = useStudentData(readActiveEnrollments);
  const resource = { loading: !enrollments && !error, error, reload: retry };

  if (error?.response?.status === 401) return <StudentDataState error={error} retry={retry} />;

  return (
    <main className="container mx-auto w-[min(1180px,92%)]! py-[clamp(1.5rem,4vw,3.5rem)] my-courses" aria-labelledby="my-courses-title">
      <header className="mb-[clamp(1.25rem,3vw,2rem)] flex flex-wrap items-center justify-between gap-x-6 gap-y-[.9rem] border-b border-[var(--line)] pb-[1.15rem] [&_h1]:m-0 [&_p]:m-0 [&_p]:mt-[.35rem]">
        <div>
          <h1 id="my-courses-title">{instructor ? "My learning" : "My Courses"}</h1>
          {!!enrollments?.length && (
            <p>{enrollments.length} {enrollments.length === 1 ? "course" : "courses"} in your library</p>
          )}
        </div>
        {!instructor && <Link className="button secondary" to="/student/course-progress">Course Progress</Link>}
      </header>
      <RequestState resource={resource} loadingVariant="cards" loadingLabel="Loading your courses…">
        {enrollments?.length ? (
          <PagedRecords items={enrollments}>{rows => <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,18rem),1fr))] gap-5 min-[1000px]:grid-cols-3">
            {rows.map(({ id, course, progress }) => (
              <EnrolledCourseCard key={id} course={course} progress={progress} />
            ))}
          </div>}</PagedRecords>
        ) : (
          <div className="panel p-[clamp(1.5rem,5vw,3.25rem)]">
            <h2 className="mb-[.35rem]">Your library is empty</h2>
            <p>Enroll in a course to start learning.</p>
            <Link className="button" to="/student/browse">Browse courses <span aria-hidden="true">→</span></Link>
          </div>
        )}
      </RequestState>
    </main>
  );
}
