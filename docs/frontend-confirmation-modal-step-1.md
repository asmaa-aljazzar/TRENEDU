# Confirmation modal step 1

The shared [ConfirmationModal.jsx](../client/src/components/shared/confirmation/ConfirmationModal.jsx) uses a native dialog controlled by `isOpen`. It links the dialog to its title and message and exposes Confirm and Cancel handlers. Pressing Escape calls the Cancel handler.

The Redux store currently has a placeholder reducer. That store does not need to change to write the modal component.

The first review found missing imports for `useRef` and `useId`. Both imports are now present, and `npm run lint` passed from `client/`. The dialog has yet to be mounted and checked in a browser.

The next step is to define the confirmation Context and its hook, then wire them to a provider.
