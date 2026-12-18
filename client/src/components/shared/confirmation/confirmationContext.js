import { createContext, useContext } from "react";

export const ConfirmationContext = createContext(null);

export function useConfirmation() {
  const confirm = useContext(ConfirmationContext);

  if (confirm === null) {
    throw new Error(
      "useConfirmation must be used inside ConfirmationProvider",
    );
  }

  return confirm;
}