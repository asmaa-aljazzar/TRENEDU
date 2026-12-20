# Course curriculum preview

Published free and paid courses show a curriculum preview before enrollment. The public course detail response includes lesson titles, order, estimated study time, video presence, and resource counts. Preview rows are labeled Locked and do not link to lessons. Lesson notes, video identifiers, resources, and assignments continue to require enrollment through the learner endpoints.

Paid courses keep their checkout control above the preview. Enrolled learners see active lesson links after the protected lessons request succeeds.

Verified against the local API that Cinematic Filmmaking returns three preview rows with only the expected metadata, and that the learner lessons endpoint returns 401 without a session. To verify in the browser, open a paid course with an unenrolled student account, check the checkout action, and confirm that the preview rows cannot be opened. Browser verification is pending.
