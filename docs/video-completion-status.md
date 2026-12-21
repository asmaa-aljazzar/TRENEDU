# Video and lesson status

LessonCompletion.jsx removes the checking message and displays video completion separately from quiz requirements. TrackedVideo.jsx checks for playback on readiness and flushes samples when playback stops or buffers.

Open a video lesson with a pending quiz and check the assessment link at 90% coverage. Chrome recorded 62% on lesson 26 for Lina, persisted across reloads. YouTube stalled around 60 seconds in this environment. A simulated 96% response verified the completed video status and assessment link. Build, targeted lint and 17 progress and submission tests passed.
