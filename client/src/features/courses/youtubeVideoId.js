const youtubeHosts = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "music.youtube.com",
  "youtu.be",
  "www.youtu.be",
  "youtube-nocookie.com",
  "www.youtube-nocookie.com",
]);

const videoIdPattern = /^[A-Za-z0-9_-]{11}$/;

export function extractYoutubeVideoId(value) {
  if (typeof value !== "string" || !value.trim()) return null;

  let url;
  try {
    url = new URL(value.trim());
  } catch {
    return null;
  }

  if (!["http:", "https:"].includes(url.protocol) || !youtubeHosts.has(url.hostname.toLowerCase())) {
    return null;
  }

  let videoId;
  if (url.hostname.toLowerCase().endsWith("youtu.be")) {
    videoId = url.pathname.split("/").filter(Boolean)[0];
  } else if (url.pathname === "/watch") {
    videoId = url.searchParams.get("v");
  } else {
    videoId = url.pathname.match(/^\/(?:embed|shorts|live|v)\/([^/]+)/)?.[1];
  }

  return videoId && videoIdPattern.test(videoId) ? videoId : null;
}
