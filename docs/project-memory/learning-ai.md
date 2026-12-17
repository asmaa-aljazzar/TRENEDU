# AI quiz generation and grading assistance

## Setup

From `server`, run `rtk proxy php artisan migrate` to add the nullable `submissions.ai_suggested_grade` column if the migration has not already run. The implementation reuses `tasks.is_ai_generated` and `submissions.ai_feedback`. Existing submissions start with no suggested grade. Configure `OPENROUTER_API_KEY` in the server environment or `server/.env`. The default `OPENROUTER_MODEL` is `openai/gpt-5.4-mini`. Select an OpenRouter Responses API model with Structured Outputs support if overriding it. Run `rtk proxy php artisan config:clear` if the configuration was cached locally. [OpenRouter Structured Outputs](https://openrouter.ai/docs/guides/features/structured-outputs) · [Default model](https://openrouter.ai/openai/gpt-5.4-mini)

Both endpoints support `instructor` and `admin` in the role segment. An active approved instructor must own the course. Active admins use the admin routes. The routes enforce scoped IDs and share a limit of six requests per minute per authenticated account. As with other mutations from React, send `Accept: application/json` and `Content-Type: application/json`, include the session cookies, and send `X-XSRF-TOKEN` after obtaining the CSRF cookie and signing in. [Authentication](step-4-authentication.md)

## Generate a quiz

`POST /api/{role}/courses/{course}/lessons/{lesson}/tasks/generate-quiz`

```json
{
  "title": "Routing fundamentals",
  "question_count": 3,
  "pass_score": 67
}
```

The required fields are `title` and `question_count` (1–10). Send optional `source_text` for a transcript or notes, or the API uses the lesson content. The source must contain 1–12,000 characters. `due_at` and `pass_score` are optional and use the usual task rules. Generation is available on draft and rejected courses so a manager can review the result before publication.

Expect `201 Created`, a `Location` header for the normal task endpoint, and the normal task resource under `data`. It returns `type: "quiz"`, `is_ai_generated: true`, and questions with four options, one answer key, and one point each. Managers can edit the generated task through the standard task API. The learner curriculum API omits the answer key and existing scoring grades learner attempts. [Task API](step-5-tasks.md)

## Suggest a grade

`POST /api/{role}/courses/{course}/lessons/{lesson}/tasks/{task}/submissions/{submission}/suggest-grade`

The request needs no body. It supports pending text assignments and mixed or written quizzes. Grading assistance rejects attachments and limits the submitted assessment data to 40,000 characters. For a mixed quiz, Laravel scores objective answers and combines those points with the model's suggested written points using the task weights.

Expect `200 OK` with the normal submission resource. For a new suggestion it includes fields like the following under `data`:

```json
{
  "ai_suggested_grade": 80,
  "ai_feedback": "Include an assertion for the response status.",
  "grade": null,
  "status": "submitted",
  "graded_at": null
}
```

The suggestion is saved and reused on repeat requests while the attempt is pending. Instructor/admin submission reads include the suggestion. Student submission responses omit it. Managers finalize the official grade via the existing `PATCH .../submissions/{submission}` endpoint with a body such as `{"grade":72}`. A manual grade recorded during generation takes precedence. [Submission API](step-5-submissions.md)

## Provider and failure behavior

`app/Services/LearningAi` calls the OpenRouter Responses API and validates its structured response. Requests send the relevant lesson source or written responses and task prompts. For grading, the payload excludes account identifiers, objective answer keys, and attachment URLs. Requests set `store: false`, require support for request parameters, filter routing with `data_collection: deny`, and supply no tools. The provider call runs outside database transactions. Before writing the result, the controller locks the affected records and rechecks authorization and state. [OpenRouter provider routing](https://openrouter.ai/docs/guides/routing/provider-selection)

Expect `422` for invalid inputs or unsupported grading material, `409` for conflicting course or submission state, `429` for local throttling, `502` for an unusable provider result, and `503` when provider configuration is missing or the request fails. Provider errors leave task and submission data intact.

## Verification

From `server`, run `rtk proxy php artisan test tests/Feature/LearningAi`. The feature tests send HTTP requests through Laravel with the OpenRouter transport faked. They cover quiz generation and scoring, answer-key privacy, grade suggestions for assignments and mixed quizzes, manager permissions, scoped IDs, provider errors, repeated requests, and manual grading during an AI request.

After switching providers, six focused tests passed with 55 assertions. A separate live smoke test used the configured OpenRouter key, two synthetic requests through the Laravel APIs, and an isolated in-memory SQLite database. OpenRouter returned HTTP 200 for both calls. Laravel generated and saved a multiple-choice quiz with four options, then saved a grade suggestion of 100/100 and feedback for a correct synthetic assignment answer. The submission remained pending with its final grade unset. The live smoke test passed 2 tests and 12 assertions.
