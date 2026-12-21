import { Link } from "react-router-dom";

// Show automatic viewing and assessment progress with next steps.
export default function LessonCompletion({ courseId, hasVideo, progress, syncError, isCompleted, nextLesson, courseComplete }) {
  const pending = progress?.pending_tasks;
  const watched = progress?.watched_percent;
  return <div className="mt-4 [&>p]:mb-2">
    {!isCompleted && <>
      {syncError && <p role="alert">Progress tracking unavailable. Reload the lesson to reconnect.</p>}
      {hasVideo && watched >= 90 && <p role="status">✓ Video completed</p>}
      {hasVideo && watched < 90 && <p>Video watched · {watched}% (90% required)</p>}
      {pending?.assignment > 0 && <p>Assignments to submit · {pending.assignment}</p>}
      {pending?.quiz > 0 && <p>
        {pending.quiz === 1 ? "Pass the quiz" : `Pass ${pending.quiz} quizzes`} to complete this lesson.{" "}
        <a href="#lesson-assessments">Go to assessments</a>
      </p>}
    </>}
    <div className="flex flex-wrap items-center gap-x-[.6rem] gap-y-[.35rem]">
      {nextLesson && <Link className="button secondary" to={nextLesson.path}>Next lesson <span aria-hidden="true">→</span></Link>}
      {courseComplete && <Link className="button" to={`/student/courses/${courseId}/certificate`}>View certificate</Link>}
    </div>
  </div>;
}
