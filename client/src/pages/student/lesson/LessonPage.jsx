import "./LessonPage.css";
import CourseCurriculum from "./CourseCurriculum";
import useCourseCurriculum from "./useCourseCurriculum";
import LessonPageSkeleton from "./LessonPageSkeleton";
import LessonReading from "./LessonReading";
import LessonResources from "./LessonResources";
import LessonCompletion from "./LessonCompletion";
import { RequestState } from "../../../components/shared/ui";
import { useResource } from "../../../hooks/useApi";

import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import api from "../../../services/api";

export default function LessonPage() {
  return (
    <div className="lesson-shell">
      <LessonPageContent />
    </div>
  );
}

function LessonAssessments({ path }) {
  const tasks = useResource(path + "/tasks", true);

  if (tasks.data?.length === 0) return null;
  return <section className="panel" aria-labelledby="lesson-assessments">
    <h2 id="lesson-assessments">Assessments</h2>
    <RequestState resource={tasks}>
      <ul>
        {tasks.data?.map((task) => <li key={task.id}>
          <Link to={path + "/tasks/" + task.id}>{task.title}</Link>
          {" · "}{task.type === "quiz" ? "Quiz" : "Assignment"}
        </li>)}
      </ul>
    </RequestState>
  </section>;
}

function LessonPageContent() {
  const { courseId, lessonId } = useParams();
  const location = useLocation();
  const curriculum = useCourseCurriculum(courseId);
  const endpoint = `/student/courses/${courseId}/lessons/${lessonId}`;

  const [result, setResult] = useState(null);

  useEffect(() => {
    const controller = new AbortController();

    async function loadLesson() {
      try {
        const response = await api.get(endpoint, {
          signal: controller.signal,
        });

        setResult({
          endpoint,
          lesson: response.data.data ?? response.data,
        });
      } catch (error) {
        if (controller.signal.aborted) return;

        const status = error.response?.status;
        const message = error.response?.data?.message;

        setResult({
          endpoint,
          error: status,
          failed: true,
          needsLogin: status === 401 || message === "Unauthenticated.",
        });
      }
    }

    loadLesson();
    return () => controller.abort();
  }, [endpoint]);

  if (result?.endpoint !== endpoint) {
    return <LessonPageSkeleton />;
  }

  if (result.needsLogin) {
    return (
      <main className="lesson-page">
        <h1>Sign in to view this lesson</h1>
        <Link to="/login" state={{ from: location.pathname + location.search }}>
          Sign in
        </Link>
      </main>
    );
  }

  if (result.failed) {
    return (
      <p role="alert">
        Could not load the lesson{result.error ? ` (${result.error})` : ""}.
      </p>
    );
  }

  const lesson = result.lesson;
  const videoId = lesson.youtube_id;

  return (
    <main className="lesson-page">
      <header>
        {lesson.courseTitle && <p>{lesson.courseTitle}</p>}
        <h1>{lesson.title}</h1>
      </header>

      <div className="lesson-page__player-row">
        <div className="lesson-page__video">
          {videoId ? (
            <iframe
              className="lesson-page__iframe"
              src={`https://www.youtube.com/embed/${encodeURIComponent(videoId)}`}
              title={lesson.title}
              allowFullScreen
            />
          ) : (
            <p>No video is available for this lesson.</p>
          )}
        </div>

        <CourseCurriculum
          courseId={courseId}
          lessonId={lessonId}
          curriculum={curriculum}
        />
      </div>

      <LessonReading content={lesson.content} />

      <LessonCompletion
        key={`${courseId}:${lessonId}`}
        courseId={courseId}
        lessonId={lessonId}
      />

      <LessonResources courseId={courseId} lessonId={lessonId} />
      <LessonAssessments path={endpoint} />
    </main>
  );
}
