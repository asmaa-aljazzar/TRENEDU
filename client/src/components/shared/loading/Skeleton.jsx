export default function Skeleton({
  width = "100%",
  height = "1rem",
  borderRadius = "0.375rem",
}) {
  return (
    <div
      aria-hidden="true"
      style={{
        width,
        height,
        borderRadius,
        backgroundColor: "var(--skeleton-color, #e5e7eb)",
      }}
    />
  );
}