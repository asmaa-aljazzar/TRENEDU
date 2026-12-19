import Markdown from "react-markdown";

export default function LessonReading({ content }) {
  if (!content?.trim()) return null;

  return (
    <section aria-labelledby="reading-heading">
      <h2 id="reading-heading">Reading material</h2>

      <div className="lesson-page__reading">
        <Markdown skipHtml>{content}</Markdown>
      </div>
    </section>
  );
}