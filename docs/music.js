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
