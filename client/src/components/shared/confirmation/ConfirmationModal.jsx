import { useEffect, useId, useRef } from "react";

export default function ConfirmationModal({
    isOpen,
    title,
    message,
    confirmLabel = "Confirm",
    // User chose
    onConfirm,
    onCancel,
}) {
    // gives us access to the actual <dialog> element,
    // so we can call its native showModal() and close() methods.
    const dialogRef = useRef(null); 
    const titleId = useId();
    const messageId = useId();

    useEffect(() => {
        const dialog = dialogRef.current;

        if (isOpen && !dialog.open) {
            dialog.showModal();
        } else if (!isOpen && dialog.open) {
            dialog.close();
        }
    }, [isOpen]);

    return (
        <dialog
            ref={dialogRef} // dialogRef.current to get the element
            aria-labelledby={titleId}
            aria-describedby={messageId}
            onCancel={(event) => {
                event.preventDefault();
                onCancel();
            }}
        >
            <h2 id={titleId}>{title}</h2>
            <p id={messageId}>{message}</p>

            <button type="button" onClick={onCancel}>
                Cancel
            </button>
            <button type="button" onClick={onConfirm}>
                {confirmLabel}
            </button>
        </dialog>
    );
}