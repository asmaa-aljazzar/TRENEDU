# Lesson YouTube links

Lesson creation now accepts a YouTube video URL rather than asking instructors to find and enter a raw video ID.

## Changes

- Accepts YouTube watch, short, embed, live, and `youtu.be` links.
- Extracts and previews the 11-character video ID before saving.
- Rejects unsupported or malformed URLs in the client and posts only the extracted `youtube_id` to Laravel.
- Keeps the lesson video optional.

## Verification

- `node --test tests/youtube-video-id.test.mjs` covers supported URL formats and invalid/non-YouTube links.
- Frontend build and lint pass.
- Browser preview confirmed a YouTube watch or short URL displays the extracted video ID in the lesson form.

## Open work

- Seeded demo videos and example resource download URLs remain separate fixtures; this change does not replace them with production media links.
