const track = document.getElementById("portfolio-music");
const options = document.getElementById("music-options");
const speed = document.getElementById("music-speed");
const skipButtons = options.querySelectorAll("[data-skip]");
const status = document.getElementById("music-status");

function syncSeekControls() {
  const canSeek = Number.isFinite(track.duration);
  for (const button of skipButtons) button.disabled = !canSeek;
}

for (const button of skipButtons) {
  button.addEventListener("click", () => {
    const target = track.currentTime + Number(button.dataset.skip);
    track.currentTime = Math.min(track.duration, Math.max(0, target));
  });
}

speed.addEventListener("change", () => {
  track.playbackRate = Number(speed.value);
});

track.addEventListener("durationchange", syncSeekControls);
track.addEventListener("error", showError);
track.querySelector("source").addEventListener("error", showError);

function showError() {
  options.hidden = true;
  status.hidden = false;
}

if (track.error) {
  showError();
} else {
  syncSeekControls();
  options.hidden = false;
}

const dock = document.getElementById("music-dock");
const storageKey = "portfolio-music";
let saved = null;

try {
  saved = JSON.parse(sessionStorage.getItem(storageKey));
} catch {
  // Audio controls still work if storage is unavailable.
}

if (saved) {
  const restoredSpeed = [...speed.options].find(option => Number(option.value) === saved.rate);
  if (restoredSpeed) {
    speed.value = restoredSpeed.value;
    track.playbackRate = saved.rate;
  }
}

function resumeTrack() {
  if (Number.isFinite(saved?.time) && Number.isFinite(track.duration)) {
    track.currentTime = Math.min(track.duration, Math.max(0, saved.time));
  }
  if (saved?.playing && track.currentTime < track.duration) {
    // A new page can require another user gesture even after playback started.
    track.play().catch(() => {});
  }
}

if (saved?.time > 0 || saved?.playing) {
  if (track.readyState >= HTMLMediaElement.HAVE_METADATA) resumeTrack();
  else {
    track.addEventListener("loadedmetadata", resumeTrack, { once: true });
    track.preload = "metadata";
  }
}

dock.addEventListener("toggle", () => {
  if (dock.open) track.preload = "metadata";
});

dock.addEventListener("keydown", event => {
  if (event.key !== "Escape" || !dock.open) return;
  dock.open = false;
  dock.querySelector("summary").focus();
});

for (const event of ["playing", "pause", "ended"]) {
  track.addEventListener(event, () => {
    dock.toggleAttribute("data-playing", !track.paused && !track.ended);
  });
}

window.addEventListener("pagehide", () => {
  try {
    const time = track.readyState ? track.currentTime : saved?.time ?? 0;
    sessionStorage.setItem(storageKey, JSON.stringify({
      time,
      rate: track.playbackRate,
      playing: !track.paused && !track.ended,
    }));
  } catch {
    // Ignore storage failures during navigation.
  }
});
