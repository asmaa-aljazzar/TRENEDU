import "./LessonMetadata.css";

export function formatStudyTime(minutes) {
  const hours = Math.floor(minutes / 60);
  const remaining = minutes % 60;
  return [hours && `${hours} hr`, remaining && `${remaining} min`].filter(Boolean).join(" ");
}

export default function LessonMetadata({ lesson }) {
  return <span className="lesson-metadata">
    {lesson.has_video && <span>Video</span>}
    {lesson.study_minutes > 0 && <span>
      <time dateTime={`PT${lesson.study_minutes}M`}>{formatStudyTime(lesson.study_minutes)}</time> estimated
    </span>}
    {Number.isInteger(lesson.resources_count) && <span>
      {lesson.resources_count} {lesson.resources_count === 1 ? "resource" : "resources"}
    </span>}
  </span>;
}

