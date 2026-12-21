import { useEffect, useId, useState } from "react";
import { FormDialogPortal } from "./formDialogPortal";

export default function FormDialog({ open, onClose, title, children, triggerRef }) {
  const [dialog, setDialog] = useState(null);
  const titleId = useId();

  useEffect(() => {
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) {
      dialog.close();
      triggerRef?.current?.focus();
    }
  }, [dialog, open, triggerRef]);

  return <dialog ref={setDialog} className="form-dialog" aria-labelledby={titleId} onCancel={event => {
    event.preventDefault();
    onClose();
  }}>
    <FormDialogPortal.Provider value={dialog ?? undefined}>
      <div className="form-dialog__body">
        <header className="spread">
          <h2 id={titleId}>{title}</h2>
          <button className="secondary" type="button" onClick={onClose}>Close</button>
        </header>
        {children}
      </div>
    </FormDialogPortal.Provider>
  </dialog>;
}
