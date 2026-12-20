import { lessonStyles } from "./lessonStyles";
import CourseCurriculum from "./CourseCurriculum";
import LessonPageSkeleton from "./LessonPageSkeleton";
import LessonReading from "./LessonReading";
import LessonResources from "./LessonResources";
import LessonCompletion from "./LessonCompletion";
import LessonMetadata from "../../../components/student/CourseLessons/LessonMetadata";
import { RequestState } from "../../../components/shared/ui";
import { CourseReviewForm } from "../../../features/courses/CourseReviewForm";
import { useResource } from "../../../hooks/useApi";

import { useEffect, useState } from "react";
import { Link, useLocation, useOutletContext } from "react-router-dom";
import api from "../../../services/api";

export default function LessonPage() {
  return (
    <div className={lessonStyles.shell}>
      <LessonPageContent />
    </div>
  );
}

function LessonAssessments({ path, lessonPath }) {
  const tasks = useResource(path + "/tasks", true);

  if (tasks.data?.length === 0) return null;
  return <section className="panel" aria-labelledby="lesson-assessments">
    <h2 id="lesson-assessments">Assessments</h2>
    <RequestState resource={tasks}>
      <ul>
        {tasks.data?.map((task) => <li key={task.id}>
          <Link className="button secondary" to={lessonPath + "/tasks/" + task.id}>{task.title}</Link>
          {" · "}{task.type === "quiz" ? "Quiz" : "Assignment"}
        </li>)}
      </ul>
    </RequestState>
  </section>;
}

function LessonPageContent() {
  const { courseId, lessonId, lessonPath, lessons } = useOutletContext();
  const location = useLocation();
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
      <main className={lessonStyles.page}>
        <h1>Sign in to view this lesson</h1>
        <Link className="button secondary" to="/login" state={{ from: location.pathname + location.search }}>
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

  return <LessonDetails key={endpoint} endpoint={endpoint} lesson={result.lesson}
    courseId={courseId} lessonId={lessonId} lessonPath={lessonPath} lessons={lessons} />;
}

function LessonDetails({ endpoint, lesson, courseId, lessonId, lessonPath, lessons }) {
  const [savedCompletion, setSavedCompletion] = useState(null);
  const [visitError, setVisitError] = useState(false);
  const [visitAttempt, setVisitAttempt] = useState(0);
  const lessonIndex = lessons.findIndex(item => item.id === lessonId);
  const isCompleted = savedCompletion ?? Boolean(lessons[lessonIndex]?.is_completed);
  const nextLesson = lessons[lessonIndex + 1];
  const videoId = lesson.youtube_id;

  useEffect(() => {
    let active = true;
    api.put(endpoint + "/visit").catch(() => {
      if (active) setVisitError(true);
    });
    return () => { active = false; };
  }, [endpoint, visitAttempt]);

  return (
    <main className={lessonStyles.page}>
      <header>
        {lesson.courseTitle && <p>{lesson.courseTitle}</p>}
        <h1>{lesson.title}</h1>
        <LessonMetadata lesson={lesson} />
      </header>

      <div className={lessonStyles.playerRow}>
        <div>
          <div className={lessonStyles.video}>
            {videoId ? (
              <iframe
                className={lessonStyles.iframe}
                src={`https://www.youtube.com/embed/${encodeURIComponent(videoId)}`}
                title={lesson.title}
                allowFullScreen
              />
            ) : (
              <p>No video is available for this lesson.</p>
            )}
          </div>
          <LessonCompletion
            courseId={courseId}
            lessonId={lessonId}
            isCompleted={isCompleted}
            onCompletionChange={setSavedCompletion}
            nextLesson={nextLesson}
          />
          {visitError && <div className="actions">
            <span role="alert">Could not save where you stopped.</span>
            <button type="button" className="secondary" onClick={() => {
              setVisitError(false);
              setVisitAttempt(attempt => attempt + 1);
            }}>Try again</button>
          </div>}
        </div>

        <CourseCurriculum
          lessonId={lessonId}
          lessons={lessons}
          isCompleted={isCompleted}
        />
      </div>

      <section className={lessonStyles.courseReview} aria-labelledby="lesson-course-review-title">
        <h2 id="lesson-course-review-title">Course rating & review</h2>
        <CourseReviewForm courseId={courseId} refreshKey={isCompleted} inline />
      </section>

      <LessonReading content={lesson.content} />
      <LessonResources courseId={courseId} lessonId={lessonId} />
      <LessonAssessments path={endpoint} lessonPath={lessonPath} />
    </main>
  );
}
