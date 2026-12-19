# Instructor pending-submissions queue

`/instructor/submissions` now reads the paginated `GET /api/instructor/submissions/pending` endpoint. It shows all reviewable pending attempts for the signed-in approved instructor, 15 per page by default, ordered by submission time and ID. The dashboard keeps its limited preview and shares the queue's ownership and deleted-content filters. Assessment-specific submission lists still use their scoped endpoint.

Start Laravel from `server` and run `npm run dev` from `client`. Sign in as the demo instructor and open Project feedback. In the browser, 16 temporary attempts appeared as 15 on the first page and one on the second. The second-page attempt opened and saved a final grade of 84/100, then disappeared from the queue. All 16 temporary attempts were removed after verification.

Laravel feature tests verify authorization, pagination, ownership, deleted-content exclusion, and request validation. The endpoint is part of this change and must be deployed with the frontend. It requires no database migration.
