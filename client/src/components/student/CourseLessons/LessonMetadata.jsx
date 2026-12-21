import { formatStudyTime } from "./formatStudyTime";
export default function LessonMetadata({ lesson }) {
  return <span className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[.85rem] font-normal text-[var(--muted)]">
    {lesson.has_video && <span>Video</span>}
    {lesson.study_minutes > 0 && <span>
      <time dateTime={`PT${lesson.study_minutes}M`}>{formatStudyTime(lesson.study_minutes)}</time> estimated
    </span>}
    {Number.isInteger(lesson.resources_count) && <span>
      {lesson.resources_count} {lesson.resources_count === 1 ? "resource" : "resources"}
    </span>}
  </span>;
}
