import Skeleton from "../../../components/shared/loading/Skeleton";

export default function LessonPageSkeleton() {
  return (
    <main className="lesson-page lesson-loading">
      <p className="lesson-loading__status" role="status">
        Loading lesson…
      </p>

      <Skeleton width="min(65%, 24rem)" height="2rem" />

      <div className="lesson-page__player-row">
        <div className="lesson-loading__video">
          <Skeleton height="100%" borderRadius="0.5rem" />
        </div>

        <aside className="lesson-loading__panel" aria-hidden="true">
          <Skeleton width="65%" height="1.25rem" />
          <Skeleton width="90%" />
          <Skeleton width="75%" />
          <Skeleton width="85%" />
        </aside>
      </div>

      <div className="lesson-loading__panel">
        <Skeleton width="min(40%, 12rem)" height="1.25rem" />
        <Skeleton />
        <Skeleton width="80%" />
      </div>
    </main>
  );
}