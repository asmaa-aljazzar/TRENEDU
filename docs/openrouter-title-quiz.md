# OpenRouter quiz generation

Learning AI uses OpenRouter again with the configured `OPENROUTER_API_KEY` and `OPENROUTER_MODEL`. The quiz form still takes only the title and generates five editable questions. Title-only generation skips document processing and web search. The quiz request uses low reasoning and prefers lower-latency providers. Laravel waits up to 90 seconds for OpenRouter, and the browser waits up to 110 seconds for Laravel.

To verify, open Assignments & quizzes as an instructor, select a lesson, and generate five questions from a title. Confirm the preview before saving. Live generation was not exercised after this change.
