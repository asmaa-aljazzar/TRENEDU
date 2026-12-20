# Student My Reviews

Students can open My Learning → My Reviews at `/student/my-reviews`. The page lists their course ratings, comments, dates, and any moderation status. Published courses link back to the catalog. The authenticated `GET /api/student/reviews` endpoint scopes results to the current user and paginates them.

To verify, sign in as a student with a seeded review, open My Reviews, and check the rating and course link. Compare with another student to confirm the review does not appear for their account. The PHP syntax, route registration, and diff were checked. Browser verification is pending.
