# Confirmation modal step 2

The shared dialog and [confirmationContext.js](../client/src/components/shared/confirmation/confirmationContext.js) live together under `client/src/components/shared/confirmation/`. The Context defaults to `null`, and `useConfirmation()` throws a clear error when called outside a provider.

[ConfirmationProvider.jsx](../client/src/components/shared/confirmation/ConfirmationProvider.jsx) supplies the `confirm` function through Context and renders one shared dialog. The provider holds one request at a time, returns `false` to a second caller while a request is pending, and resolves the active request with `true` on Confirm or `false` on Cancel or Escape.

The provider was reviewed and `npm run lint` passed from `client/`. [Step 3](frontend-confirmation-modal-step-3.md) covers mounting and browser verification. Canceling a pending dialog on role change is still open.
