const motion = matchMedia("(prefers-reduced-motion: reduce)");

for (const video of document.querySelectorAll(".gallery video")) {
  const playback = video.parentElement.querySelector(".playback");
  let wantsPlay = !motion.matches;
  let visible = false;

  function showPlayback() {
    playback.hidden = false;
    playback.classList.toggle("playing", !video.paused);
    playback.setAttribute("aria-label", video.paused ? "Воспроизвести видео" : "Приостановить видео");
  }

  function syncPlayback() {
    if (visible && wantsPlay && !document.hidden) {
      video.play().catch(showPlayback);
    } else {
      video.pause();
      showPlayback();
    }
  }

  video.addEventListener("playing", showPlayback);
  video.addEventListener("pause", showPlayback);
  playback.addEventListener("click", () => {
    wantsPlay = video.paused;
    syncPlayback();
  });
  motion.addEventListener("change", () => {
    wantsPlay = !motion.matches;
    syncPlayback();
  });
  document.addEventListener("visibilitychange", syncPlayback);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncPlayback();
  }).observe(video);
}
