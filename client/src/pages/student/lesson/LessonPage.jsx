import "./LessonPage.css";
import CourseCurriculum from "./CourseCurriculum";
import useCourseCurriculum from "./useCourseCurriculum";
import LessonPageSkeleton from "./LessonPageSkeleton";
import LessonReading from "./LessonReading";
import LessonResources from "./LessonResources";
import LessonCompletion from "./LessonCompletion";

import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import api from "../../../api";

export default function LessonPage() {
  return (
    <div className="lesson-shell">
      <LessonPageContent />
    </div>
  );
}

function LessonPageContent() {
  const { courseId, lessonId } = useParams();
  const curriculum = useCourseCurriculum(courseId);
  const endpoint = `/api/student/courses/${courseId}/lessons/${lessonId}`;

  const [result, setResult] = useState(null);
  const [loginError, setLoginError] = useState("");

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

  async function handleTestLogin(event) {
    event.preventDefault();
    setLoginError("");

    const form = new FormData(event.currentTarget);

    try {
      await api.get("/sanctum/csrf-cookie");
      await api.post("/login", {
        email: form.get("email"),
        password: form.get("password"),
      });

      window.location.reload();
    } catch (error) {
      const status = error.response?.status;
      setLoginError(
        status ? `Login failed (${status}).` : "Could not reach Laravel.",
      );
    }
  }

  if (result?.endpoint !== endpoint) {
    return <LessonPageSkeleton />;
  }

  if (result.needsLogin) {
    return (
      <main className="lesson-page">
        <h1>Sign in to test the lesson</h1>

        <form onSubmit={handleTestLogin}>
          <label>
            Email
            <input name="email" type="email" autoComplete="username" required />
          </label>

          <label>
            Password
            <input
              name="password"
              type="password"
              autoComplete="current-password"
              required
            />
          </label>

          <button type="submit">Sign in to test</button>
          {loginError && <p role="alert">{loginError}</p>}
        </form>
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
    </main>
  );
}
