import { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import Skeleton from "../../../components/shared/loading/Skeleton";
import LoadingState from "../../../components/shared/loading/LoadingState";
import { showToast } from "../../../features/ui/uiSlice";
import { getLessonProgress, updateLessonProgress } from "./lessonProgressApi";
import { CourseReviewForm } from "../../../features/courses/CourseReviewForm";

export default function LessonCompletion({ courseId, lessonId }) {
    const dispatch = useDispatch();
    const [isCompleted, setIsCompleted] = useState(null);
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        const controller = new AbortController();

        getLessonProgress(courseId, lessonId, controller.signal)
            .then(({ data }) => {
                if (!controller.signal.aborted) {
                    setIsCompleted(data.is_completed);
                }
            })
            .catch(() => {
                if (!controller.signal.aborted) {
                    setError("Could not load lesson progress.");
                }
            });

        return () => controller.abort();
    }, [courseId, lessonId]);

    async function toggleCompletion() {
        setIsSaving(true);
        setError("");

        try {
            const { data } = await updateLessonProgress(courseId, lessonId, {
                is_completed: !isCompleted,
            });

            setIsCompleted(data.is_completed);
            dispatch(showToast({
                id: crypto.randomUUID(),
                type: "success",
                message: data.is_completed ? "Lesson completed" : "Lesson marked incomplete",
            }));
        } catch (error) {
            const status = error.response?.status;
            const needsSignIn = status === 401 || status === 419;
            const message = needsSignIn
                ? "Sign in again to save lesson progress."
                : "Could not save lesson progress. Try again.";

            setError(message);
            dispatch(showToast({
                id: crypto.randomUUID(),
                type: needsSignIn ? "warning" : "error",
                message,
            }));
        } finally {
            setIsSaving(false);
        }
    }

    if (isCompleted === null) {
        return error ? (
            <p role="alert">{error}</p>
        ) : (
            <div>
                <p className="lesson-loading__status" role="status">
                    Loading lesson progress…
                </p>
                <Skeleton width="12rem" height="2.75rem" />
            </div>
        );
    }

    const buttonLabel = isCompleted ? "Mark as incomplete" : "Mark lesson complete";

    return (
        <div className="lesson-completion">
            <p role="status">{isCompleted ? "Completed" : "Incomplete"}</p>

            <button
                type="button"
                className={
                    isCompleted
                        ? "secondary lesson-completion__button"
                        : "lesson-completion__button"
                }
                onClick={toggleCompletion}
                disabled={isSaving}
            >
                {isSaving ? "Saving…" : buttonLabel}
            </button>

            {isSaving && <LoadingState label="Saving lesson progress…" compact />}
            {error && <p>{error}</p>}
            <section className="lesson-course-review" aria-labelledby="lesson-course-review-title">
                <h2 id="lesson-course-review-title">Course rating & review</h2>
                <CourseReviewForm courseId={courseId} refreshKey={isCompleted} inline />
            </section>
        </div>
    );
}
