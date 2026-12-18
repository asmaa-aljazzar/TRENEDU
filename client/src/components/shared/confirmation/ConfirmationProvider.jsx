import { useRef, useState } from "react";
import ConfirmationModal from "./ConfirmationModal";
import { ConfirmationContext } from "./confirmationContext";

export default function ConfirmationProvider({ children }) {
  const [request, setRequest] = useState(null);
  const resolveRef = useRef(null);

  function confirm(options) {
    if (resolveRef.current !== null) {
      return Promise.resolve(false);
    }

    return new Promise((resolve) => {
      resolveRef.current = resolve;
      setRequest(options);
    });
  }

  function finish(accepted) {
    const resolve = resolveRef.current;
    resolveRef.current = null;
    setRequest(null);
    resolve?.(accepted);
  }

  return (
    <ConfirmationContext.Provider value={confirm}>
      {children}

      <ConfirmationModal
        isOpen={request !== null}
        title={request?.title}
        message={request?.message}
        confirmLabel={request?.confirmLabel}
        onConfirm={() => finish(true)}
        onCancel={() => finish(false)}
      />
    </ConfirmationContext.Provider>
  );
}

//? How to use 
// const accepted = await confirm({ title: "Delete this course?" });

// if (accepted) {
//   deleteCourse();
// }

//? Steps
//* 1. confirm() opens the modal. It creates a Promise and calls setRequest(options).
// Now request contains the title, so isOpen={request !== null} becomes true.
// The code after await waits while the page stays interactive.
//* 2. resolveRef.current remembers how to answer.
// The Promise gives us a resolve function. We save it in a ref because the user might click a button several seconds later.
// Changing the ref doesn’t need to redraw anything.
//* 3. finish(true) or finish(false) answers and closes the modal.
// Confirm calls finish(true). Cancel or Escape calls finish(false).
// finish clears the request to close the modal, then calls resolve(accepted) so the page continues with the user’s answer.