import PagedRecords from "../../shared/PagedRecords";
import { dashboardClass } from "../../../pages/student/dashboardStyles";
import LoadingState from "../../../components/shared/loading/LoadingState";
import { useEffect, useRef, useState } from "react";
import { readStudentPages } from "../../../pages/student/studentCourseData";
import { studentLessonLinks } from "../../../pages/student/studentLessonPaths";
import DashboardIcon from "./DashboardIcon";
import CourseLessonLinks from "../CourseLessons/CourseLessonLinks";

const dateFormat = new Intl.DateTimeFormat("en", { dateStyle: "medium" });

export default function ContinueLearning({ courses, total, filter, onFilterChange }) {
  const dialog = useRef(null);
  const [selected, setSelected] = useState(null);
  const [lessons, setLessons] = useState(null);
  const [lessonError, setLessonError] = useState(false);
  const shown = courses.filter(({ status, progress }) =>
    filter !== "completed" || status === "completed" || progress.completion_percentage === 100);

  useEffect(() => {
    if (!selected) return;
    dialog.current.showModal();
    const controller = new AbortController();

    readStudentPages(`/student/courses/${selected.id}/lessons`, controller.signal)
      .then(({ items }) => { if (!controller.signal.aborted) setLessons(studentLessonLinks(selected, items)); })
      .catch(() => { if (!controller.signal.aborted) setLessonError(true); });

    return () => controller.abort();
  }, [selected]);

  function showLessons(course) {
    setLessons(null);
    setLessonError(false);
    setSelected(course);
  }

  return (
    <section className={dashboardClass("dashboard-panel continue-learning")} id="my-courses" aria-labelledby="courses-title">
      <div className={dashboardClass("dashboard-panel-head")}>
        <div>
          <h2 id="courses-title">Continue Learning</h2>
          {total > courses.length && <p>Showing the {courses.length} most recent enrollments.</p>}
        </div>
        <div className={dashboardClass("period-controls")} role="group" aria-label="Filter courses">
          <button type="button" aria-pressed={filter === "all"} onClick={() => onFilterChange("all")}>All courses</button>
          <button type="button" aria-pressed={filter === "completed"} onClick={() => onFilterChange("completed")}>Completed</button>
        </div>
      </div>
      {shown.length ? (
        <PagedRecords key={filter} items={shown} pageSize={10}>{rows => <div className={dashboardClass("course-table-wrap")}>
          <table className={dashboardClass("dashboard-course-table")}>
            <thead><tr>
              <th scope="col">Course</th><th scope="col">Lessons completed</th><th scope="col">Enrolled on</th>
              <th scope="col">Progress</th><th scope="col"><span className={dashboardClass("dashboard-visually-hidden")}>Course lessons</span></th>
            </tr></thead>
            <tbody>
              {rows.map(({ enrollment_id, course, enrolled_at, progress }) => (
                <tr key={enrollment_id}>
                  <th scope="row"><div className={dashboardClass("course-info")}><strong>{course.title}</strong></div></th>
                  <td>{progress.completed_lessons} of {progress.total_lessons}</td>
                  <td>{enrolled_at && <time dateTime={enrolled_at}>{dateFormat.format(new Date(enrolled_at))}</time>}</td>
                  <td><div className={dashboardClass("course-progress")}>
                    <progress className={dashboardClass("dashboard-progress")} value={progress.completion_percentage} max={100} aria-label={course.title + " progress"} />
                    <span>{progress.completion_percentage}%</span>
                  </div></td>
                  <td><button type="button" className={dashboardClass("secondary course-action")} onClick={() => showLessons(course)} aria-label={"View lessons for " + course.title}>
                    <DashboardIcon name="courses" size={14} /><span>View lessons</span>
                  </button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>}</PagedRecords>
      ) : <p className={dashboardClass("course-empty")} role="status">{total ? "No courses match this view." : "You haven’t enrolled in any courses yet."}</p>}
      <dialog className={dashboardClass("course-dialog")} ref={dialog} onClose={() => setSelected(null)} aria-labelledby="course-lessons-title">
        {selected && (
          <>
            <div className={dashboardClass("course-dialog-head")}>
              <h2 id="course-lessons-title">{selected.title}</h2>
              <form method="dialog"><button className={dashboardClass("secondary course-action")} aria-label="Close lessons"><DashboardIcon name="close" size={19} /></button></form>
            </div>
            {lessonError ? <p role="alert">Couldn’t load course lessons.</p>
              : !lessons ? <LoadingState label="Loading lessons…" />
                : lessons.length ? <CourseLessonLinks lessons={lessons} />
                  : <p>No lessons are available.</p>}
          </>
        )}
      </dialog>
    </section>
  );
}
