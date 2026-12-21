import { createContext } from "react";

// Native modal dialogs sit in the browser's top layer. Their popovers must stay inside it.
export const FormDialogPortal = createContext(undefined);
