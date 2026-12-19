function lessonSlug(title) {
  const slug = title.normalize("NFKD").toLowerCase().replace(/\p{M}/gu, "")
    .replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "");
  return /^\d+$/.test(slug) ? `lesson-${slug}` : slug || "lesson";
}

export function studentLessonLinks(course, lessons) {
  const courseKey = /^\d+$/.test(course.slug) ? `--${course.slug}` : course.slug;
  const base = `/student/courses/${encodeURIComponent(courseKey)}/lessons`;
  const slugs = lessons.map(lesson => lessonSlug(lesson.title));
  const counts = new Map();
  for (const slug of slugs) counts.set(slug, (counts.get(slug) ?? 0) + 1);

  return lessons.map((lesson, index) => {
    const slug = slugs[index];
    const routeKey = counts.get(slug) > 1 ? `${slug}--${lesson.id}` : slug;
    return { ...lesson, routeKey, path: `${base}/${encodeURIComponent(routeKey)}` };
  });
}
