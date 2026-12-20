# Course rating after lesson completion

An enrolled learner must complete at least one existing lesson from a published course to post or edit its course review. Laravel checks active enrollment and saved lesson progress. Marking the only completed lesson incomplete closes review creation and editing again. Existing review history is still available.

The lesson player shows **Course rating & review** immediately below the player alongside lesson completion. After marking the lesson complete, **Rate this course** opens a rating and review form in place. The instructor profile uses the same eligibility check and form. A review belongs to the course, with one review per learner and course.

To verify, use an enrolled account without any completed lessons, then mark a lesson complete and post a rating from the lesson page. Open My Reviews to check the saved entry. PHP syntax was checked and the existing review test fixture was updated. Browser verification is pending.
