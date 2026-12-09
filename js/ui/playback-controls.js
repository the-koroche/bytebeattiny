import { player, ensurePlayer, loadCode } from "../player-manager.js";
import { getVisualizer } from "../visualizer-manager.js";

export function setupPlaybackControls(codeEditor) {
  const sampleInput = document.querySelector("#sample-index");
  const elapsedOutput = document.querySelector("#elapsed-time");
  const seekbar = document.querySelector("#seekbar");
  const errorText = document.querySelector("#error-text");
  const buttonStop = document.querySelector("#stop-button");
  const buttonRewind = document.querySelector("#rewind-button");
  const buttonReverse = document.querySelector("#reverse-button");
  const buttonPause = document.querySelector("#pause-button");
  const buttonPlay = document.querySelector("#play-button");
  const volumeRange = document.querySelector("#volume-range");
  const volumeValue = document.querySelector("#volume-value");

  let editingSample = false;
  let previousSpeed = 0;
  let draggingSeekbar = false;
  let furthestSample = 0;

  function formatTime(sample) {
    const seconds = Math.abs(sample) / Math.max(1, player.sampleRate || 8000);
    const minutes = Math.floor(seconds / 60);
    const remainder = (seconds % 60).toFixed(3).padStart(6, "0");
    return `${sample < 0 ? "−" : ""}${String(minutes).padStart(2, "0")}:${remainder}`;
  }

  function updatePosition(sample = player.t) {
    if (!editingSample && sampleInput) sampleInput.value = String(Math.trunc(sample));
    if (elapsedOutput) elapsedOutput.textContent = formatTime(sample);
    if (seekbar && !draggingSeekbar) {
      const current = Math.max(0, Math.trunc(sample));
      furthestSample = Math.max(furthestSample, current);
      const max = Math.max(1, furthestSample);
      seekbar.max = String(max);
      seekbar.value = String(Math.min(current, max));
      seekbar.disabled = furthestSample === 0;
      seekbar.style.setProperty("--seek-progress", `${(current / max) * 100}%`);
    }
  }

  player.onTimeUpdate = updatePosition;

  function setStatus(message, isError = false) {
    if (!errorText) return;
    errorText.textContent = message;
    errorText.classList.toggle("is-error", isError);
  }

  function updateSpeedButtons(speed) {
    const reverseSpeed = speed < 0 ? Math.abs(speed) : 0;
    const forwardSpeed = speed > 0 ? speed : 0;
    const reverseValue = buttonReverse.querySelector(".speed-value");
    const forwardValue = buttonPlay.querySelector(".speed-value");

    if (reverseValue) reverseValue.textContent = reverseSpeed > 1 ? `${reverseSpeed}×` : "";
    if (forwardValue) forwardValue.textContent = forwardSpeed > 1 ? `${forwardSpeed}×` : "";

    buttonReverse.disabled = speed <= -64;
    buttonPlay.disabled = speed >= 64;
    buttonReverse.classList.toggle("is-active", speed < 0);
    buttonPlay.classList.toggle("is-active", speed > 0);
    buttonPause.classList.toggle("is-active", speed === 0);
    buttonReverse.setAttribute("aria-pressed", String(speed < 0));
    buttonPlay.setAttribute("aria-pressed", String(speed > 0));
    buttonPause.setAttribute("aria-pressed", String(speed === 0));
    buttonReverse.setAttribute("aria-label", reverseSpeed ? `Reverse at ${reverseSpeed}x; press again to double speed` : "Reverse playback");
    buttonPlay.setAttribute("aria-label", forwardSpeed ? `Play at ${forwardSpeed}x; press again to double speed` : "Play");
    buttonReverse.title = reverseSpeed ? `Reverse · ${reverseSpeed}×` : "Reverse playback";
    buttonPlay.title = forwardSpeed ? `Play · ${forwardSpeed}×` : "Play";
  }

  async function setPlaybackSpeed(speed) {
    await ensurePlayer();
    const nextSpeed = Math.max(-64, Math.min(64, speed));
    player.speed = nextSpeed;
    updateSpeedButtons(nextSpeed);
    const result = await loadCode(codeEditor.value, errorText);
    codeEditor.setError(!result.success);
    if (result.success) setStatus(nextSpeed === 0 ? "Playback paused" : `Playing at ${Math.abs(nextSpeed)}×`);
  }

  buttonPlay?.addEventListener("click", () => setPlaybackSpeed(player.speed <= 0 ? 1 : player.speed * 2).catch(e => setStatus(e.message, true)));
  buttonPause?.addEventListener("click", () => setPlaybackSpeed(0).catch(e => setStatus(e.message, true)));
  buttonReverse?.addEventListener("click", () => setPlaybackSpeed(player.speed >= 0 ? -1 : player.speed * 2).catch(e => setStatus(e.message, true)));
  buttonStop?.addEventListener("click", async () => {
    await ensurePlayer();
    player.stop();
    await setPlaybackSpeed(0);
    getVisualizer()?.clear?.();
    furthestSample = 0;
    updatePosition(0);
    setStatus("Playback stopped");
  });
  buttonRewind?.addEventListener("click", async () => {
    await ensurePlayer();
    player.t = 0;
    getVisualizer()?.clear?.();
    furthestSample = 0;
    updatePosition(0);
    setStatus("Returned to start");
  });

  function pauseForEditing() {
    if (editingSample) return;
    editingSample = true;
    previousSpeed = player.speed;
    player.speed = 0;
  }

  sampleInput?.addEventListener("focus", pauseForEditing);
  function commitSample() {
    if (!editingSample) return;
    const parsed = Number.parseInt(sampleInput.value, 10);
    if (Number.isFinite(parsed)) player.t = parsed;
    updatePosition(player.t);
    editingSample = false;
    player.speed = previousSpeed;
  }
  sampleInput?.addEventListener("blur", commitSample);
  sampleInput?.addEventListener("keydown", event => {
    if (event.key === "Enter") {
      event.preventDefault();
      commitSample();
      sampleInput.blur();
    } else if (event.key === "Escape") {
      sampleInput.value = String(player.t);
      editingSample = false;
      player.speed = previousSpeed;
      sampleInput.blur();
    }
  });

  seekbar?.addEventListener("pointerdown", () => {
    // The seekbar is enabled only after playback has initialized the player.
    // Pause synchronously so a quick pointer release cannot race initialization.
    draggingSeekbar = true;
    previousSpeed = player.speed;
    player.speed = 0;
  });
  seekbar?.addEventListener("input", () => {
    const value = Number(seekbar.value);
    player.t = value;
    updatePosition(value);
    seekbar.style.setProperty("--seek-progress", `${(value / Math.max(1, Number(seekbar.max))) * 100}%`);
  });
  const finishSeeking = () => {
    if (!draggingSeekbar) return;
    draggingSeekbar = false;
    player.speed = previousSpeed;
    updatePosition(player.t);
  };
  seekbar?.addEventListener("change", finishSeeking);
  seekbar?.addEventListener("pointerup", finishSeeking);
  seekbar?.addEventListener("pointercancel", finishSeeking);
  seekbar?.addEventListener("blur", finishSeeking);

  volumeRange?.addEventListener("input", () => {
    const value = Number(volumeRange.value);
    player.volume = value / 100;
    if (volumeValue) volumeValue.textContent = `${value}%`;
    volumeRange.style.setProperty("--range-progress", `${(value / 150) * 100}%`);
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
  updatePosition(0);
}
