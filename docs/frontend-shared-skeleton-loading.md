# Shared skeleton loading

[LoadingState](../client/src/components/shared/loading/LoadingState.jsx) uses the existing [Skeleton](../client/src/components/shared/loading/Skeleton.jsx) component for page placeholders, card grids, table rows, and compact action feedback. Shared request and mutation states, route fallbacks, and standalone loading sections use it. The lesson player keeps its layout-specific placeholders. Loading labels are available to screen readers.

To verify, open the course catalog and payment history with the frontend and Laravel running. The skeleton should be replaced by the loaded cards or orders. Changing the course on the progress page should replace the loading state with the new course's summary.

Browser checks observed the catalog-card and payment-history skeletons before the data loaded and confirmed they cleared afterward. Student materials and the progress selector also loaded successfully. Frontend lint, production build, and payment session tests passed. The build still reports the existing chunk-size warning.
