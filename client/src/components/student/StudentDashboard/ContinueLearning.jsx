import { useEffect, useRef, useState } from "react";
import api from "../../../api";
import DashboardIcon from "./DashboardIcon";

const dateFormat = new Intl.DateTimeFormat("en", { dateStyle: "medium" });

export default function ContinueLearning({ courses, total, query, filter, onFilterChange }) {
  const dialog = useRef(null);
  const [selected, setSelected] = useState(null);
  const [lessons, setLessons] = useState(null);
  const [lessonError, setLessonError] = useState(false);
  const search = query.trim().toLowerCase();
  const shown = courses.filter(({ course, status, progress }) =>
    (filter !== "completed" || status === "completed" || progress.completion_percentage === 100)
    && course.title.toLowerCase().includes(search));

  useEffect(() => {
    if (!selected) return;
    dialog.current.showModal();
    const controller = new AbortController();

    api.get("/student/courses/" + selected.id + "/lessons", { params: { per_page: 100 }, signal: controller.signal })
      .then(({ data }) => { if (!controller.signal.aborted) setLessons(data); })
      .catch(() => { if (!controller.signal.aborted) setLessonError(true); });

    return () => controller.abort();
  }, [selected]);

  function showLessons(course) {
    setLessons(null);
    setLessonError(false);
    setSelected(course);
  }

  return (
    <section className="dashboard-panel continue-learning" id="my-courses" aria-labelledby="courses-title">
      <div className="dashboard-panel-head">
        <div>
          <h2 id="courses-title" tabIndex={-1}>Continue Learning</h2>
          {total > courses.length && <p>Showing the {courses.length} most recent enrollments.</p>}
        </div>
        <div className="period-controls" role="group" aria-label="Filter courses">
          <button type="button" aria-pressed={filter === "all"} onClick={() => onFilterChange("all")}>All courses</button>
          <button type="button" aria-pressed={filter === "completed"} onClick={() => onFilterChange("completed")}>Completed</button>
        </div>
      </div>
      {shown.length ? (
        <div className="course-table-wrap">
          <table className="dashboard-course-table">
            <thead><tr>
              <th scope="col">Course</th><th scope="col">Lessons completed</th><th scope="col">Enrolled on</th>
              <th scope="col">Progress</th><th scope="col"><span className="dashboard-visually-hidden">Course lessons</span></th>
            </tr></thead>
            <tbody>
              {shown.map(({ enrollment_id, course, enrolled_at, progress }) => (
                <tr key={enrollment_id}>
                  <th scope="row"><div className="course-info"><strong>{course.title}</strong></div></th>
                  <td>{progress.completed_lessons} of {progress.total_lessons}</td>
                  <td>{enrolled_at && <time dateTime={enrolled_at}>{dateFormat.format(new Date(enrolled_at))}</time>}</td>
                  <td><div className="course-progress">
                    <progress value={progress.completion_percentage} max={100} aria-label={course.title + " progress"} />
                    <span>{progress.completion_percentage}%</span>
                  </div></td>
                  <td><button type="button" className="course-action" onClick={() => showLessons(course)} aria-label={"View lessons for " + course.title}>
                    <DashboardIcon name="courses" size={14} /><span>View lessons</span>
                  </button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <p className="course-empty" role="status">{total ? "No courses match this view." : "You haven’t enrolled in any courses yet."}</p>}
      <dialog className="course-dialog" ref={dialog} onClose={() => setSelected(null)} aria-labelledby="course-lessons-title">
        {selected && (
          <>
            <div className="course-dialog-head">
              <h2 id="course-lessons-title">{selected.title}</h2>
              <form method="dialog"><button className="course-action" aria-label="Close lessons"><DashboardIcon name="close" size={19} /></button></form>
            </div>
            {lessonError ? <p role="alert">Couldn’t load course lessons.</p>
              : !lessons ? <p role="status">Loading lessons…</p>
                : lessons.data.length ? (
                  <>
                    {lessons.meta.total > lessons.data.length && <p>Showing the first {lessons.data.length} lessons.</p>}
                    <ol>{lessons.data.map((lesson) => <li key={lesson.id}>{lesson.title}</li>)}</ol>
                  </>
                )
                  : <p>No lessons are available.</p>}
          </>
        )}
      </dialog>
    </section>
  );
}
