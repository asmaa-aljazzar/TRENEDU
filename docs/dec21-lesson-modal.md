# Add lesson modal

The Courses & lessons route at `/instructor/courses` now opens the existing lesson form in a native modal. The add trigger respects existing course status rules. Dismissing it retains the draft for the current course. A successful save closes the dialog, resets the form and reloads the lessons. The trigger regains focus on close.

Verified open and Escape close in Chrome. No live lesson was created.
