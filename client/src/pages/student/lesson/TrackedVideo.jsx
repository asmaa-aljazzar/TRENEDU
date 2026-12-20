import { useEffect, useRef } from "react";
import { updateLessonProgress } from "./lessonProgressApi";

let apiReady;

function loadPlayer() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (!apiReady) {
    apiReady = new Promise((resolve, reject) => {
      window.onYouTubeIframeAPIReady = () => resolve(window.YT);
      const script = document.createElement("script");
      script.src = "https://www.youtube.com/iframe_api";
      script.onerror = reject;
      document.head.append(script);
    });
  }
  return apiReady;
}

export default function TrackedVideo({ videoId, title, courseId, lessonId, completed, onProgress, onError }) {
  const container = useRef(null);
  const done = useRef(completed);
  useEffect(() => { done.current = completed; }, [completed]);

  useEffect(() => {
    const frame = document.createElement("iframe");
    frame.className = "lesson-page__iframe";
    frame.title = title;
    frame.allowFullscreen = true;
    frame.src = `https://www.youtube.com/embed/${encodeURIComponent(videoId)}?enablejsapi=1&origin=${encodeURIComponent(window.location.origin)}`;
    container.current.replaceChildren(frame);
    let active = true;
    let player;
    let timer;
    let queue = Promise.resolve();

    function send(event) {
      if (done.current || !active) return;
      const duration = player.getDuration();
      if (!duration) return false;
      const payload = { event, duration, position: player.getCurrentTime(), video_id: videoId };
      queue = queue.then(async () => {
        if (done.current) return;
        const { data } = await updateLessonProgress(courseId, lessonId, payload);
        if (active) {
          done.current = data.is_completed;
          onProgress(data);
          onError(false);
        }
      }).catch(() => { if (active) onError(true); });
      return true;
    }

    let lastPosition = 0;
    let lastTick = 0;
    let lastSent = 0;

    function tick(reset = false, flush = false) {
      if (!active || done.current) return;
      const now = performance.now();
      const position = player.getCurrentTime();
      const expected = (now - lastTick) / 1000 * player.getPlaybackRate();
      const seek = position < lastPosition || position - lastPosition > expected + 0.6;
      if (reset || seek || flush || now - lastSent >= 4000) {
        if (send(reset || seek || !lastSent ? "start" : "sample")) lastSent = now;
      }
      lastTick = now;
      lastPosition = position;
    }

    function stateChanged({ data }) {
      if (!active) return;
      const playing = timer !== undefined;
      clearInterval(timer);
      timer = undefined;
      if (data === window.YT.PlayerState.PLAYING) {
        if (playing) tick(false, true);
        tick(true);
        timer = setInterval(tick, 500);
      } else if (playing) {
        tick(false, true);
      }
    }

    loadPlayer().then(YT => {
      if (active) player = new YT.Player(frame, { events: {
        onReady: ({ target }) => {
          const data = target.getPlayerState();
          if (data === YT.PlayerState.PLAYING && !timer) stateChanged({ data });
        },
        onStateChange: stateChanged,
      } });
    }).catch(() => { if (active && !done.current) onError(true); });
    return () => {
      active = false;
      clearInterval(timer);
      player?.destroy();
      frame.remove();
    };
  }, [courseId, lessonId, videoId, title, onProgress, onError]);

  return <div ref={container} />;
}
