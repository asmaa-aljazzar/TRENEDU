import Skeleton from "./Skeleton";

export default function CourseCardSkeleton() {
    return (
        <div style={{ display: "grid", gap: "0.75rem" }}>
            <Skeleton height="10rem" borderRadius="0.5rem" />
            <Skeleton width="75%" height="1.25rem" />
            <Skeleton width="50%" />
        </div>
    );
}