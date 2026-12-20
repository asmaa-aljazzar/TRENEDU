# Admin course approvals

The admin navigation links to `/admin/course-approvals`. The page lists submitted courses, shows their lessons on request, and lets the administrator publish or reject a course after confirming the decision.

The screen uses the existing Laravel admin endpoints for course listing, lesson listing, and course status updates. Draft courses only enter the queue after the instructor submits them for review.

To verify, submit a draft in Instructor Studio, open Course approvals as an administrator, expand its lessons, and publish or reject it. The queue should remove the reviewed course. A published course should appear in the student catalog. No course was submitted, published, or rejected during this change.
