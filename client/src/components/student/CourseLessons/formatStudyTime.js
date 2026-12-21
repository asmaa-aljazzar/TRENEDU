// Format an estimated lesson duration for course and lesson labels.
export function formatStudyTime(minutes) {
  const hours = Math.floor(minutes / 60);
  const remaining = minutes % 60;
  return [hours && `${hours} hr`, remaining && `${remaining} min`].filter(Boolean).join(" ");
}
