import { useState } from "react";
import { useDispatch } from "react-redux";
import { Link } from "react-router-dom";
import LoadingState from "../../../components/shared/loading/LoadingState";
import { showToast } from "../../../app/store/slices/uiSlice";
import { updateLessonProgress } from "./lessonProgressApi";

export default function LessonCompletion({ courseId, lessonId, isCompleted, onCompletionChange, nextLesson }) {
    const dispatch = useDispatch();
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState("");

    async function toggleCompletion() {
        setIsSaving(true);
        setError("");

        try {
            const { data } = await updateLessonProgress(courseId, lessonId, {
                is_completed: !isCompleted,
            });

            onCompletionChange(data.is_completed);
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

    const buttonLabel = isCompleted ? "Mark as incomplete" : "Mark lesson complete";

    return (
        <div className="mt-4 [&>p:first-child]:mb-2">
            <p role="status">{isCompleted ? "Completed" : "Incomplete"}</p>

            <div className="flex flex-wrap items-center gap-x-[.6rem] gap-y-[.35rem]">
                <button type="button"
                    className={isCompleted ? "secondary min-w-[min(100%,12rem)]" : "min-w-[min(100%,12rem)]"}
                    onClick={toggleCompletion} disabled={isSaving}>
                    {isSaving ? "Saving…" : buttonLabel}
                </button>
                {nextLesson && <Link className={isCompleted ? "button" : "button secondary"} to={nextLesson.path}>
                    Next lesson <span aria-hidden="true">→</span>
                </Link>}
            </div>

            {isSaving && <LoadingState label="Saving lesson progress…" compact />}
            {error && <p>{error}</p>}
        </div>
    );
}
