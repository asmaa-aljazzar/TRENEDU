import { useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "sonner";
import { dismissToast } from "../../../features/ui/uiSlice";

export default function ToastBridge() {
    const toasts = useSelector((state) => state.ui.toasts);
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
        } for (const { id, message } of toasts) {
            if (shown.has(id)) continue;

            shown.add(id);
            toast(message, {
                id,
                onDismiss: () => dispatch(dismissToast(id)),
                onAutoClose: () => dispatch(dismissToast(id)),
            });
        }


    }, [toasts, dispatch]);

    return null;
}

