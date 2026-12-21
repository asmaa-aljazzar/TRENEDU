# Confirmed QA fixes

The active course route uses `CourseEntry.jsx`. Missing courses and checkout slugs now offer a catalog recovery link. Invalid checkout return references also link to payment history and the catalog.

`SubmissionQueue.jsx` renders the learner name and submission time. The pending and assessment-specific instructor collection endpoints eager-load the name. Student responses remain private. `StudentAssessment.jsx` shows written answers, quiz answers and HTTP(S) file links for submitted attempts. First attempts show Submit and valid later attempts show Resubmit. Eligibility follows the existing deadline and stored attempt-number limit. The API still authorizes the write.

`AdminCategories.jsx` generates an editable slug for new categories from Latin letters and numbers. Existing slugs stay stable when editing a name. Names without supported characters require a manually entered slug. CSS fits Edit and Delete inside the category table at 390px.

The public catalog waits for session resolution before rendering the recommendation action. Public and student mobile disclosures handle Escape. Chrome fixture checks covered the active course and checkout recovery links, recommendation flash, public Escape, category sizing and slug generation, queue identity and time, and open and closed submission forms. Laravel tests cover the instructor queue name and time and submission access. No Stripe checkout session or file upload was performed.
