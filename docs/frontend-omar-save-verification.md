# Omar instructor save verification

On December 18, 2026, the local Vite frontend and Laravel API were tested in the browser using the demo instructor. Start Laravel with `php artisan serve --host=localhost --port=8000` from `server` and run `npm run dev` from `client`. Use the local demo credentials documented in [project memory](project-memory/step-6-factories-and-seeders.md).

| Flow | Browser result |
| --- | --- |
| Instructor profile at `/instructor/profile` | Saved a temporary headline, confirmed it after reloading, then restored and verified the original headline. |
| Manual quiz in `/instructor/quizzes` | Created a multiple-choice quiz, edited the title, and confirmed the edit after reloading. |
| AI quiz in `/instructor/quizzes` | The first run returned HTTP 503 because the initial Laravel process could not reach OpenRouter. With outbound access, OpenRouter generated two real questions using synthetic text. The review page opened, the title edit saved, and both questions remained after reloading. |
| Manual grading at `/instructor/submissions/1/2/2/2` | Published 73/100 on the local demo attempt, confirmed it after reloading, and verified the attempt left the pending queue. The grade remains in the local database. |
| Assessment deletion | Verified cancel and confirmation on the manual test quiz and confirmed it stayed absent after reloading. Also removed the generated test quiz through the new action. |
| Session | Verified login, logout, and redirect to `/login` when opening a protected grading URL while signed out. |

`client/src/pages/instructor/Assessment.jsx` and `client/src/features/assessments/TaskForm.jsx` now expose the Laravel assessment delete action for editable courses. The form asks for confirmation, displays request errors, and returns to the current lesson after deletion. The AI requests in `QuizStudio.jsx` and `GradeSubmission.jsx` now use the 60-second timeout defined in `client/src/services/api.js` to allow for Laravel's 45-second provider timeout.

`npm run lint`, `npm run build`, and `php artisan test tests/Feature/LearningAi` passed. The Laravel suite covered six tests and 55 assertions using a faked provider. Fresh live AI grade suggestion was outside the browser verification. The live quiz test requires Laravel to have outbound access to the configured OpenRouter endpoint.
