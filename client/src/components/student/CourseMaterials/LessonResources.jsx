function resourceUrl(value) {
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

export default function LessonResources({ resources }) {
  return (
    <section>
      <h2>Lesson resources</h2>
      {/* Placeholder for the shared resource list and empty state. */}
      {resources.length === 0 ? <p>No resources for this lesson.</p> : (
        <ul>
          {resources.map(resource => {
            const url = resourceUrl(resource.file_url);
            return (
              <li key={resource.id}>
                {url ? <a href={url} target="_blank" rel="noopener noreferrer">{resource.title}</a>
                  : <span>{resource.title} (link unavailable)</span>}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
