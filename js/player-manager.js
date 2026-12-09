import { BytebeatPlayer } from "../bbt.js";

export const player = new BytebeatPlayer();
let initialized = false;
let initializationPromise = null;
let lastSuccessfulSource = null;
let loadQueue = Promise.resolve();

export async function ensurePlayer(onTimeUpdateCallback) {
  if (!initialized) {
    if (!initializationPromise) {
      initializationPromise = player.init()
        .then(() => {
          initialized = true;
        })
        .catch(error => {
          initializationPromise = null;
          throw error;
        });
    }
    await initializationPromise;
  }

  if (onTimeUpdateCallback) player.onTimeUpdate = onTimeUpdateCallback;
  return player;
}

/**
 * Compile source without sacrificing the last working expression.
 * Calls are serialized because editor input can trigger many rapid compilations.
 */
export function loadCode(source, statusElement) {
  const compile = async () => {
    // Parsing/compilation is safe before audio initialization. This avoids
    // creating an AudioContext during page load, outside a user gesture.
    const result = player.load(source);
    if (result.success) {
      lastSuccessfulSource = source;
    } else if (lastSuccessfulSource !== null) {
      // Re-submit the known-good source so the AudioWorklet is explicitly
      // restored, while preserving the player's current speed and time.
      const restored = player.load(lastSuccessfulSource);
      if (!restored.success) {
        console.error("[BBT] Could not restore the last successful expression:", restored.error);
      }
    }

    if (statusElement) {
      statusElement.textContent = result.success
        ? "Expression compiled"
        : `Compile error: ${result.error}`;
      statusElement.classList.toggle("is-error", !result.success);
    }

    return result;
  };

  const pending = loadQueue.then(compile, compile);
  loadQueue = pending.catch(error => {
    console.error("[BBT] Expression compilation failed unexpectedly:", error);
  });
  return pending;
}
