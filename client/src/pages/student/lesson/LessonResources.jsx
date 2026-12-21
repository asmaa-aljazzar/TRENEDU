import LoadingState from "../../../components/shared/loading/LoadingState";
import useLessonResources from "./useLessonResources";
import LessonResourceDownload from "./LessonResourceDownload";


export default function LessonResources({ courseId, lessonId }) {
    const result = useLessonResources(courseId, lessonId);

    return (
        <section aria-labelledby="lesson-resources-heading">
            <h2 id="lesson-resources-heading">Lesson resources</h2>

            {!result ? (
                <LoadingState label="Loading resources…" />
            ) : result.error ? (
                <p role="alert">Could not load the lesson resources.</p>
            ) : result.resources.length === 0 ? (
                <p>No resources are attached to this lesson.</p>
            ) : (
                <ul className="m-0 grid list-none gap-2 p-0" role="list">
                    {result.resources.map((resource) => {
                        const title = resource.title || "Open resource";

                        return (
                            <li key={resource.id} className="flex flex-wrap gap-2">
                                <a
                                    className="button secondary flex flex-[1_1_14rem] justify-between break-words"
                                    href={resource.file_url}
                                    target="_blank"
                                    rel="noreferrer"
                                    aria-label={`${title} (opens in a new tab)`}
                                >
                                    <span>{title}</span>
                                    <span aria-hidden="true">↗</span>
                                </a>
                                <LessonResourceDownload resource={resource} />
                            </li>
                        );
                    })}
                </ul>
            )}
        </section>
    );
}
