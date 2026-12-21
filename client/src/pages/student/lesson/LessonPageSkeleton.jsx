import Skeleton from "../../../components/shared/loading/Skeleton";
import { lessonStyles } from "./lessonStyles";

export default function LessonPageSkeleton() {
  return (
    <main className={`${lessonStyles.page} ${lessonStyles.loading}`}>
      <p className="sr-only" role="status">
        Loading lesson…
      </p>

      <Skeleton width="min(65%, 24rem)" height="2rem" />

      <div className={lessonStyles.playerRow}>
        <div className={lessonStyles.loadingVideo}>
          <Skeleton height="100%" borderRadius="0.5rem" />
        </div>

        <aside className={lessonStyles.loadingPanel} aria-hidden="true">
          <Skeleton width="65%" height="1.25rem" />
          <Skeleton width="90%" />
          <Skeleton width="75%" />
          <Skeleton width="85%" />
        </aside>
      </div>

      <div className={lessonStyles.loadingPanel}>
        <Skeleton width="min(40%, 12rem)" height="1.25rem" />
        <Skeleton />
        <Skeleton width="80%" />
      </div>
    </main>
  );
}
