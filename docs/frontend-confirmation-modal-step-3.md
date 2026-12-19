# Confirmation modal step 3

[main.jsx](../client/src/main.jsx) mounts `ConfirmationProvider` inside the Redux provider and around `RouterProvider`. This puts the routed pages inside the shared confirmation Context.

The author tested the dialog with a temporary page and then removed it. The temporary import and route are gone, and the TRENEDU index route is restored. The production build passed after the cleanup.

Clearing a pending dialog on role change is still open.
