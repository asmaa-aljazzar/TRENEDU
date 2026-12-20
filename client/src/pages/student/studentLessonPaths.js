export function namedLessonKeys(lessons) {
  const slugs = lessons.map(({ title }) => {
    const slug = title.normalize("NFKD").toLowerCase().replace(/\p{M}/gu, "")
      .replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "");
    return /^\d+$/.test(slug) ? `lesson-${slug}` : slug || "lesson";
  });
  const counts = new Map();
  for (const slug of slugs) counts.set(slug, (counts.get(slug) ?? 0) + 1);
  return slugs.map((slug, index) => counts.get(slug) > 1 ? `${slug}--${lessons[index].id}` : slug);
}

export function studentLessonLinks(course, lessons) {
  const base = `/student/courses/${course.id}/lessons`;
  return lessons.map(lesson => ({
    ...lesson,
    routeKey: String(lesson.id),
    path: `${base}/${encodeURIComponent(lesson.id)}`,
  }));
}
