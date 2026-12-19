import { useEffect, useRef, useState } from "react";
import DashboardIcon from "./DashboardIcon";

const courses = [
  {
    id: "photography", title: "The Art of Seeing", category: "Photography",
    lesson: "Read the light", updated: "Dec 18, 2026", date: "2026-12-18", progress: 67,
    practice: "Photograph one subject next to a window from three directions. Compare the shadow edges and the way the subject separates from the background.",
  },
  {
    id: "filmmaking", title: "Cinematic Filmmaking", category: "Filmmaking",
    lesson: "Coverage and movement", updated: "Dec 16, 2026", date: "2026-12-16", progress: 33,
    practice: "Film one action from a wide shot and two complementary angles. Before you cut them together, check that movement and eyelines agree.",
  },
  {
    id: "editing", title: "The Editor’s Eye", category: "Video Editing",
    lesson: "Cut on movement", updated: "Dec 14, 2026", date: "2026-12-14", progress: 75,
    practice: "Try cutting between two angles during a gesture. Move the cut a few frames earlier and later, then compare when the motion feels most continuous.",
  },
  {
    id: "color", title: "Color as Story", category: "Color Grading",
    lesson: "Create a look", updated: "Dec 12, 2026", date: "2026-12-12", progress: 100,
    practice: "Grade a short sequence in two different palettes. Compare where each grade draws your eye and how it changes the feeling of the scene.",
  },
];

export default function ContinueLearning({ query, filter, onFilterChange }) {
  const dialog = useRef(null);
  const [preview, setPreview] = useState(null);
  const search = query.trim().toLowerCase();
  const filtered = courses.filter((course) => {
    const meetsFilter = filter !== "completed" || course.progress === 100;
    const searchable = [course.title, course.category, course.lesson].join(" ").toLowerCase();
    return meetsFilter && searchable.includes(search);
  });

  useEffect(() => {
    if (preview) dialog.current.showModal();
  }, [preview]);

  return (
    <section className="dashboard-panel continue-learning" id="my-courses" aria-labelledby="courses-title">
      <div className="dashboard-panel-head">
        <div>
          <h2 id="courses-title" tabIndex={-1}>Continue Learning</h2>
          <p>Pick up where you left off.</p>
        </div>
        <div className="period-controls" role="group" aria-label="Filter courses">
          <button type="button" aria-pressed={filter === "all"} onClick={() => onFilterChange("all")}>All courses</button>
          <button type="button" aria-pressed={filter === "completed"} onClick={() => onFilterChange("completed")}>Completed</button>
        </div>
      </div>

      {filtered.length ? (
        <div className="course-table-wrap">
          <table className="dashboard-course-table">
            <thead>
              <tr>
                <th scope="col">Course</th>
                <th scope="col">Last lesson</th>
                <th scope="col">Last active</th>
                <th scope="col">Progress</th>
                <th scope="col"><span className="dashboard-visually-hidden">Open lesson</span></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((course) => (
                <tr key={course.id}>
                  <th scope="row">
                    <div className="course-info">
                      <img src={"/student-dashboard/" + course.id + ".jpg"} alt="" width="48" height="36" />
                      <span><strong>{course.title}</strong><small>{course.category}</small></span>
                    </div>
                  </th>
                  <td>{course.lesson}</td>
                  <td><time dateTime={course.date}>{course.updated}</time></td>
                  <td>
                    <div className="course-progress">
                      <progress value={course.progress} max={100} aria-label={course.title + " progress"} />
                      <span>{course.progress}%</span>
                    </div>
                  </td>
                  <td>
                    <button type="button" className="course-action" onClick={() => setPreview(course)}
                      aria-label={"Preview " + course.title + " lesson"}>
                      <DashboardIcon name={course.progress === 100 ? "check" : "play"} size={14} />
                      <span>{course.progress === 100 ? "Review" : "Resume"}</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <p className="course-empty" role="status">No courses match your search.</p>}

      <dialog className="course-dialog" ref={dialog} onClose={() => setPreview(null)} aria-labelledby="lesson-preview-title">
        {preview && (
          <>
            <div className="course-dialog-head">
              <p>{preview.title}</p>
              <form method="dialog">
                <button type="submit" className="course-action" aria-label="Close lesson preview">
                  <DashboardIcon name="close" size={19} />
                </button>
              </form>
            </div>
            <img src={"/student-dashboard/" + preview.id + ".jpg"} alt="" />
            <h2 id="lesson-preview-title">{preview.lesson}</h2>
            <p>{preview.practice}</p>
          </>
        )}
      </dialog>
    </section>
  );
}
