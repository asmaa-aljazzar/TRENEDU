# Student quiz AI feedback

The assessment page shows the latest result first and collapses older attempts. Missed multiple-choice questions in a graded attempt offer **Explain my answer**. OpenRouter receives the question, selected answer, instructor answer key, and lesson notes. It returns an explanation, review tip, and a separate practice question. Practice answers are checked in the browser and do not change the saved grade.

The learner endpoint is scoped to the course, lesson, task, and attempt. It checks ownership, course access, graded status, and whether the answer was missed before calling OpenRouter. The standard learner task payload still omits the answer key.

To verify, sign in as an enrolled learner, submit one incorrect multiple-choice answer, and request an explanation. Check that the practice answer leaves the score unchanged and that older attempts remain accessible via history. Live browser and OpenRouter feedback calls were not exercised.
