# Theme and assessment authoring dialogs

The admin and instructor form and data headings use the shared wine border token. Buttons, hovers, inputs and dialog surfaces use the existing theme tokens. Confirmation, course and form dialogs fade and translate a short distance vertically, with reduced-motion support.

At `/instructor/quizzes`, the manual form and the generated quiz review open in the shared form dialog. The selected course and lesson, saved assessment list, AI generation request and existing TaskForm are preserved. The dialog retains draft edits when dismissed until the scope changes or the draft is saved.

Verified the manual dialog and shared open and close behavior in Chrome. The live AI provider and assessment save were not called.
