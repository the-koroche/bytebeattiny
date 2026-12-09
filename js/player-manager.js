import { BytebeatPlayer } from "../bbt.js";

export const player = new BytebeatPlayer();
let initialized = false;

export async function ensurePlayer(onTimeUpdateCallback) {
  if (!initialized) {
    await player.init();
    initialized = true;
  }
  if (onTimeUpdateCallback) player.onTimeUpdate = onTimeUpdateCallback;
  return player;
}

export async function loadCode(source, statusElement) {
  await ensurePlayer();
  const result = player.load(source);
  if (statusElement) {
    statusElement.textContent = result.success ? "Expression compiled" : result.error;
    statusElement.classList.toggle("is-error", !result.success);
  }
  return result;
}
