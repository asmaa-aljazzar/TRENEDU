import { useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "sonner";
import { dismissToast } from "../../../app/store/slices/toastSlice";

export default function ToastBridge() {
    const toasts = useSelector((state) => state.toast.toasts);
    const dispatch = useDispatch();
    const shownIds = useRef(new Set());

    useEffect(() => {
        const shown = shownIds.current;
        const queuedIds = new Set(toasts.map((item) => item.id));

        for (const id of shown) {
            if (!queuedIds.has(id)) {
                toast.dismiss(id);
                shown.delete(id);
            }
        }
        for (const { id, message, type } of toasts) {
            if (shown.has(id)) continue;

            shown.add(id);

            const options = {
                id,
                onDismiss: () => dispatch(dismissToast(id)),
                onAutoClose: () => dispatch(dismissToast(id)),
            };

            if (type === "success") {
                toast.success(message, options);
            } else if (type === "warning") {
                toast.warning(message, options);
            } else if (type === "error") {
                toast.error(message, options);
            } else {
                toast(message, options);
            }
        }


    }, [toasts, dispatch]);

    return null;
}

//* A component calls dispatch(showToast({ id, type, message })),
// Or passes a success message to useAsyncAction().run(...) in useApi.
//* toastSlice adds it to state.toast.toasts.
// ToastBridge maps each toast’s type to Sonner: success, warning, error, or the default plain toast.
//* Sonner displays it through <Toaster> in main Closing or dismissing it removes it from Redux.