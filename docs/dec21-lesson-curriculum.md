# Lesson curriculum and completion display

The lesson player now uses the video frame height for its scrollable curriculum. On desktop the two existing regions sit beside one another. On mobile the curriculum stacks and scrolls inside its own panel. The reading, resources, assessments and review remain below the player. Any more extensive two-part split needs a specification of where those sections belong.

The current branch still had a self-mark button. It is removed from the learner interface. Existing completion state, badges, Next lesson, review and resume remain. The visit endpoint updates the enrolled user's last-viewed lesson. It does not award completion.

Verified a long curriculum scrolls inside the video-height panel and stored completion remains visible in Chrome. Existing progress tests passed. The authenticated progress write API still accepts learner updates. Blocking those writes or instituting a new source of completion requires an explicit workflow decision.
