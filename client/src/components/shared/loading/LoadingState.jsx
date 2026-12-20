import Skeleton from "./Skeleton";
import "./LoadingState.css";

export default function LoadingState({ label = "Loading…", variant = "detail", compact = false }) {
  return (
    <div className={compact ? "loading-state loading-state--compact" : "loading-state"} role="status">
      <span className="loading-state__label">{label}</span>
      {compact ? <Skeleton width="min(100%, 10rem)" /> :
        variant === "dashboard" ? (
          <div className="loading-state__dashboard">
            <div className="loading-state__metrics">
              {[1, 2, 3].map(card => <div className="panel loading-state__field" key={card}>
                <Skeleton width="58%" /><Skeleton width="35%" height="2rem" />
              </div>)}
            </div>
            <div className="panel loading-state__lines"><Skeleton width="35%" height="1.5rem" /><Skeleton height="7rem" /></div>
          </div>
        ) : variant === "form" ? (
          <div className="loading-state__form">
            <div className="loading-state__field"><Skeleton width="28%" height=".85rem" /><Skeleton height="2.75rem" /></div>
            <div className="loading-state__field"><Skeleton width="22%" height=".85rem" /><Skeleton height="2.75rem" /></div>
            <Skeleton width="7rem" height="2.75rem" />
          </div>
        ) : variant === "cards" ? (
          <div className="cards">
            {[1, 2, 3].map((card) => <div className="panel loading-state__lines" key={card}>
              <Skeleton width="45%" />
              <Skeleton width="85%" height="1.4rem" />
              <Skeleton />
              <Skeleton width="60%" />
            </div>)}
          </div>
        ) : variant === "table" ? (
          <div className="loading-state__lines">
            <Skeleton width="min(60%, 14rem)" height="1.5rem" />
            <Skeleton height="2.25rem" />
            <Skeleton height="2.25rem" />
            <Skeleton height="2.25rem" />
          </div>
        ) : (
          <div className="loading-state__lines">
            <Skeleton width="min(65%, 20rem)" height="1.5rem" />
            <Skeleton width="min(100%, 34rem)" />
            <Skeleton width="min(80%, 26rem)" />
          </div>
        )}
    </div>
  );
}
