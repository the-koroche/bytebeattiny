import { player, ensurePlayer, loadCode } from "../player-manager.js";
import { getVisualizer } from "../visualizer-manager.js";

export function setupPlaybackControls(codeEditor) {
  const sampleIndexInput = document.querySelector("#t-value");
  const errorText = document.querySelector("#error-text");
  const buttonStop = document.querySelector("#stop-button");
  const buttonRewind = document.querySelector("#rewind-button");
  const buttonReverse = document.querySelector("#reverse-button");
  const buttonPause = document.querySelector("#pause-button");
  const buttonPlay = document.querySelector("#play-button");
  const volumeRange = document.querySelector("#volume-range");
  const volumeValue = document.querySelector("#volume-value");

  let editingTime = false;
  let previousSpeed = 0;

  // Audio is initialized lazily from a playback-button gesture so browsers
  // do not leave the app waiting on autoplay-blocked AudioContext.resume().
  player.onTimeUpdate = newT => {
    if (!editingTime && sampleIndexInput) sampleIndexInput.value = String(newT);
  };

  function setStatus(message, isError = false) {
    if (!errorText) return;
    errorText.textContent = message;
    errorText.classList.toggle("is-error", isError);
  }

  function updateSpeedButtons(speed) {
    const reverseSpeed = speed < 0 ? Math.min(-speed * 2, 64) : 0;
    const forwardSpeed = speed > 0 ? Math.min(speed * 2, 64) : 0;
    buttonReverse.textContent = reverseSpeed ? String(reverseSpeed) : "◀";
    buttonPlay.textContent = forwardSpeed ? String(forwardSpeed) : "▶";
    buttonReverse.disabled = speed <= -64;
    buttonPlay.disabled = speed >= 64;
    buttonReverse.setAttribute("aria-label", reverseSpeed ? `Increase reverse speed to ${reverseSpeed}x` : "Reverse");
    buttonPlay.setAttribute("aria-label", forwardSpeed ? `Increase playback speed to ${forwardSpeed}x` : "Play");
  }

  async function setPlaybackSpeed(speed) {
    await ensurePlayer();
    const nextSpeed = Math.max(-64, Math.min(64, speed));
    player.speed = nextSpeed;
    updateSpeedButtons(nextSpeed);
    const result = await loadCode(codeEditor.value, errorText);
    if (result?.success) setStatus(nextSpeed === 0 ? "Playback paused" : `Playing at ${Math.abs(nextSpeed)}×`);
  }

  buttonPlay?.addEventListener("click", () => setPlaybackSpeed(player.speed <= 0 ? 1 : player.speed * 2).catch(e => setStatus(e.message, true)));
  buttonPause?.addEventListener("click", () => setPlaybackSpeed(0).catch(e => setStatus(e.message, true)));
  buttonReverse?.addEventListener("click", () => setPlaybackSpeed(player.speed >= 0 ? -1 : player.speed * 2).catch(e => setStatus(e.message, true)));
  buttonStop?.addEventListener("click", async () => {
    await ensurePlayer(); player.stop(); await setPlaybackSpeed(0);
    getVisualizer()?.clear?.(); if (sampleIndexInput) sampleIndexInput.value = "0";
    setStatus("Playback stopped");
  });
  buttonRewind?.addEventListener("click", async () => {
    await ensurePlayer(); player.t = 0; getVisualizer()?.clear?.();
    if (sampleIndexInput) sampleIndexInput.value = "0";
    setStatus("Returned to start");
  });

  sampleIndexInput?.addEventListener("focus", async () => {
    await ensurePlayer(); editingTime = true; previousSpeed = player.speed; player.speed = 0;
  });
  function commitSampleIndex() {
    if (!editingTime) return;
    const parsed = Number.parseInt(sampleIndexInput.value, 10);
    player.t = Number.isFinite(parsed) ? Math.max(0, parsed) : player.t;
    sampleIndexInput.value = String(player.t);
    editingTime = false; player.speed = previousSpeed;
  }
  sampleIndexInput?.addEventListener("blur", commitSampleIndex);
  sampleIndexInput?.addEventListener("keydown", event => {
    if (event.key === "Enter") { event.preventDefault(); commitSampleIndex(); sampleIndexInput.blur(); }
    if (event.key === "Escape") { sampleIndexInput.value = String(player.t); editingTime = false; player.speed = previousSpeed; sampleIndexInput.blur(); }
  });

  volumeRange?.addEventListener("input", () => {
    const value = Number(volumeRange.value);
    player.volume = value / 100;
    if (volumeValue) volumeValue.textContent = `${value}%`;
  });
  volumeRange?.addEventListener("wheel", event => {
    event.preventDefault();
    volumeRange.value = String(Math.max(0, Math.min(150, Number(volumeRange.value) + (event.deltaY < 0 ? 5 : -5))));
    volumeRange.dispatchEvent(new Event("input", { bubbles: true }));
  }, { passive: false });
  volumeValue?.addEventListener("click", () => {
    volumeRange.value = "100";
    volumeRange.dispatchEvent(new Event("input", { bubbles: true }));
  });
  volumeRange.value = "75";
  volumeRange.dispatchEvent(new Event("input"));
  updateSpeedButtons(0);
}
