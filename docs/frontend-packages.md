# TRENEDU frontend packages

These are the direct runtime dependencies in [client/package.json](../client/package.json), with the exact versions from [client/package-lock.json](../client/package-lock.json).

| Package | Locked version | Used for |
| --- | --- | --- |
| `react` | 19.3.1 | Builds the UI with components and hooks. The shared confirmation modal uses React Context. |
| `react-dom` | 19.3.1 | Mounts the React app in the browser from `src/main.jsx`. |
| `@reduxjs/toolkit` | 2.16.0 | Configures the shared store and defines the toast queue in `uiSlice`. |
| `react-redux` | 9.3.1 | Connects React to Redux through `Provider`, `useSelector`, and `useDispatch`. |
| `react-router-dom` | 7.18.8 | Maps URLs to pages and provides route parameters, links, and nested layouts. |
| `axios` | 1.22.0 | Sends requests to Laravel through the shared API client. |
| `sonner` | 2.0.8 | Displays toast popups. The toast bridge keeps them in sync with Redux. |
| `react-loading-skeleton` | 3.5.0 | Draws the animated placeholders used by the shared `Skeleton` component. |
| `react-markdown` | 10.1.0 | Renders headings, paragraphs, and other Markdown in [LessonReading.jsx](../client/src/pages/student/lesson/LessonReading.jsx). |

React, React DOM, and Axios were already in the initial frontend scaffold. The other runtime packages were added later.

Vite runs the development server and builds the frontend. ESLint checks the code. Both are development tools.

To install the recorded packages on a fresh clone, run `npm ci` from `client/`.
