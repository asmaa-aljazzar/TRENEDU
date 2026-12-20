# Google AI Studio for Learning AI

The Laravel Learning AI service now uses the Gemini Developer API for generation and grading. Quiz PDFs and images are sent to Gemini as inline media, including scanned PDFs. PPTX, DOCX, and plain text are read locally and sent as text. Title-only quiz generation uses Google Search grounding. The instructor reviews generated questions before saving.

Set `GEMINI_API_KEY` in `server/.env` and restart Laravel or clear cached configuration if applicable. `GEMINI_MODEL` defaults to `gemini-3.8-flash`. The selected model needs structured output and Google Search support for title-only quizzes.

After the local key was configured, a live request used Laravel's quiz file reader and generator with an image-only synthetic PDF. Gemini returned two multiple-choice questions with the correct opening time and locker code shown only in the scan. The check exercised the backend and did not save a quiz. Browser upload and grading were not exercised.
