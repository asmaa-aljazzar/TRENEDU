import Skeleton from "./Skeleton";

export default function LoadingState({ label = "Loading…", variant = "detail", compact = false }) {
  return (
    <div className={compact ? "relative my-2 w-full" : "relative my-4 w-full"} role="status">
      <span className="sr-only">{label}</span>
      {compact ? <Skeleton width="min(100%, 10rem)" /> :
        variant === "dashboard" ? (
          <div className="grid gap-4">
            <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,13rem),1fr))] gap-4">
              {[1, 2, 3].map(card => <div className="panel m-0 grid gap-[.45rem]" key={card}>
                <Skeleton width="58%" /><Skeleton width="35%" height="2rem" />
              </div>)}
            </div>
            <div className="panel m-0 grid min-w-0 gap-[.65rem]"><Skeleton width="35%" height="1.5rem" /><Skeleton height="7rem" /></div>
          </div>
        ) : variant === "form" ? (
          <div className="grid gap-4">
            <div className="grid gap-[.45rem]"><Skeleton width="28%" height=".85rem" /><Skeleton height="2.75rem" /></div>
            <div className="grid gap-[.45rem]"><Skeleton width="22%" height=".85rem" /><Skeleton height="2.75rem" /></div>
            <Skeleton width="7rem" height="2.75rem" />
          </div>
        ) : variant === "cards" ? (
          <div className="cards">
            {[1, 2, 3].map((card) => <div className="panel grid min-w-0 gap-[.65rem]" key={card}>
              <Skeleton width="45%" />
              <Skeleton width="85%" height="1.4rem" />
              <Skeleton />
              <Skeleton width="60%" />
            </div>)}
          </div>
        ) : variant === "table" ? (
          <div className="grid min-w-0 gap-[.65rem]">
            <Skeleton width="min(60%, 14rem)" height="1.5rem" />
            <Skeleton height="2.25rem" />
            <Skeleton height="2.25rem" />
            <Skeleton height="2.25rem" />
          </div>
        ) : (
          <div className="grid min-w-0 gap-[.65rem]">
            <Skeleton width="min(65%, 20rem)" height="1.5rem" />
            <Skeleton width="min(100%, 34rem)" />
            <Skeleton width="min(80%, 26rem)" />
          </div>
        )}
    </div>
  );
}
