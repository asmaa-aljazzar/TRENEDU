import assert from "node:assert/strict";
import test from "node:test";
import { extractYoutubeVideoId } from "../src/features/courses/youtubeVideoId.js";

test("extracts a video ID from standard YouTube URL formats", () => {
  const cases = [
    ["https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=30", "dQw4w9WgXcQ"],
    ["https://youtu.be/dQw4w9WgXcQ?si=example", "dQw4w9WgXcQ"],
    ["https://m.youtube.com/shorts/dQw4w9WgXcQ", "dQw4w9WgXcQ"],
    ["https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ", "dQw4w9WgXcQ"],
    ["https://youtube.com/live/dQw4w9WgXcQ", "dQw4w9WgXcQ"],
  ];

  for (const [url, expected] of cases) {
    assert.equal(extractYoutubeVideoId(url), expected);
  }
});

test("rejects malformed, unsupported, or non-YouTube links", () => {
  const invalid = [
    "",
    "not a URL",
    "https://example.com/watch?v=dQw4w9WgXcQ",
    "https://youtube.com/watch?v=too-short",
    "https://youtube.com/watch",
    "javascript://youtube.com/watch?v=dQw4w9WgXcQ",
  ];

  for (const url of invalid) {
    assert.equal(extractYoutubeVideoId(url), null);
  }
});
