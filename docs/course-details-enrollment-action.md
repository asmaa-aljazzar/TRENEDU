# Course details enrollment action

Course details now show a prominent enrollment panel below the course attributes for an unenrolled learner. Free courses show Enroll for free. Paid courses link to checkout. Signed-out and unverified visitors get the corresponding account action. The curriculum and Open first lesson render only after the enrollment-protected Laravel lessons API succeeds. Enrolled learners see an Enrolled status next to the curriculum heading.

To verify, open a free course with a student account without an enrollment. Confirm that the enrollment action appears and the curriculum stays hidden, then enroll and confirm that the lesson list replaces the enrollment panel. The implementation was reviewed in code. Browser verification is pending.
