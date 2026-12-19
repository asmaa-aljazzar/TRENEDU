# Omar frontend merge from main

Merged the fetched `main` revision `de53a34` into `omar` after saving the local frontend reorganization and verification work in checkpoint `31d987b`. Resolved conflicts in `client/src/app/App.jsx`, `client/src/app/store.js`, and `client/src/main.jsx`. The application keeps the existing route hierarchy and active stylesheet paths. The Redux store registers the instructor directory reducer alongside the UI reducer from `main`.

The entry point now mounts the shared confirmation provider and the Sonner toast bridge from `main`. Assessment deletion uses the shared confirmation dialog. Successful assessment saves and deletions, profile updates and resubmissions, and grade saves use the shared Redux toast system. Forms show request errors in place.

From `client`, `npm install`, `npm run lint`, and `npm run build` passed. With Laravel running locally and Vite on port 5173, the demo instructor created a test quiz and saw the shared save toast. Cancel kept the quiz, confirm deleted it, the shared deletion toast appeared, and the lesson list updated. The public instructor directory loaded data after both reducers were registered. Profile and grade success notifications were wired through the same mutation helper. The browser check exercised the assessment notifications.
