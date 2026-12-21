import Markdown from "react-markdown";

const readingComponents = {
  a: ({ href, title, children }) => href
    ? <a className="button secondary" href={href} title={title}>{children}</a>
    : children,
};

export default function LessonReading({ content }) {
  if (!content?.trim()) return null;

  return (
    <section aria-labelledby="reading-heading">
      <h2 id="reading-heading">Reading material</h2>

      <div className="break-words text-[var(--muted)] [&>:last-child]:mb-0">
        <Markdown skipHtml components={readingComponents}>{content}</Markdown>
      </div>
    </section>
  );
}
