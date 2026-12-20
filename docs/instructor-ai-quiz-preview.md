# Instructor AI quiz preview

In Assignments & quizzes, instructors can generate editable questions for their selected lesson in any course they own. Generation previews populate the manual form without saving anything. The instructor reviews the questions and answer keys and saves when ready.

Text from a PDF slide deck or pasted notes grounds the prompt alongside the quiz, lesson, and course titles. Without either source, OpenRouter web search uses the quiz title and lesson context. PDF extraction requires Poppler's `pdftotext` in the Laravel server PATH. PDFs must have selectable text, fit within 5 MB, and extract to at most 12,000 characters.

To verify, select a published course, generate with a PDF, review and save, then try without a file or notes. The local PATH check did not find `pdftotext`. Install Poppler and restart Laravel with the updated PATH before testing uploads. Live OpenRouter and PDF extraction were not verified.
