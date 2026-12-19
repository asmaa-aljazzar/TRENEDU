# Frontend browser verification

Brave was used to verify the reorganized frontend against the running local Laravel instance. The homepage rendered featured courses and top instructors. The instructor directory filtered by name, linked to a public profile, and opened a course from that profile. The course catalog and the fallback route rendered successfully.

The active demo instructor session opened the professional profile and selected courses and lessons in Quiz Studio. Adding and removing a question worked. The saved AI-generated quiz loaded from its direct URL after refresh. Assessment-specific submissions showed submitted and graded attempts, and the grading page displayed the stored score and AI suggestion.

The instructor dashboard response includes `meta` alongside its payload. The request hook now exposes the payload and metadata separately. The pending queue reads the dashboard payload, and scoped submissions use the metadata for pagination. After the fix, Project feedback displayed a real pending attempt and opened its grading page. The AI suggestion action returned the existing suggestion for that demo submission.

Run `npm run dev` in `client` with Laravel listening at the configured API origin. Open `/instructor/submissions` with an approved demo instructor session and a submitted attempt. The browser checks reused an existing session and existing records. They did not create a new quiz, publish a grade, change a profile, or initiate a fresh AI generation.
