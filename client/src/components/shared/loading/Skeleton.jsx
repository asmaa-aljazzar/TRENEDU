import LoadingSkeleton from "react-loading-skeleton";
import "react-loading-skeleton/dist/skeleton.css";

export default function Skeleton({
  width = "100%",
  height = "1rem",
  borderRadius = "0.375rem",
}) {
  return (
    <div aria-hidden="true" style={{ lineHeight: 1 }}>
      <LoadingSkeleton
        width={width}
        height={height}
        baseColor="var(--sand)"
        highlightColor="var(--paper)"
        borderRadius={borderRadius}
        inline
      />
    </div>
  );
}
