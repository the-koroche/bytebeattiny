import { BytebeatPlayer } from "../bbt.js";

export const player = new BytebeatPlayer();
let initialized = false;
let initializationPromise = null;
let lastSuccessfulSource = null;
let previousSuccessfulSource = null;
let activeStatusElement = null;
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

// Runtime exceptions are reported by bbt.js from inside the AudioWorklet.
// Roll back to the previously working expression instead of leaving silence.
player.eventbus.addEventListener("expression-error", event => {
  const message = event.detail?.message || "Expression evaluation failed";
  let restored = false;

  if (previousSuccessfulSource !== null) {
    const fallbackSource = previousSuccessfulSource;
    previousSuccessfulSource = null;
    const result = player.load(fallbackSource);
    if (result.success) {
      lastSuccessfulSource = fallbackSource;
      restored = true;
    }
  }

  if (!restored && lastSuccessfulSource === null) {
    player.pause();
  }

  if (activeStatusElement) {
    activeStatusElement.textContent = restored
      ? `Runtime error: ${message} — restored previous expression`
      : `Runtime error: ${message}`;
    activeStatusElement.classList.add("is-error");
  }
});

/**
 * Compile source without sacrificing the last working expression.
 * Calls are serialized because editor input can trigger many rapid compilations.
 */
export function loadCode(source, statusElement) {
  activeStatusElement = statusElement || activeStatusElement;

  const compile = async () => {
    const result = player.load(source);

    if (result.success) {
      if (lastSuccessfulSource !== null && lastSuccessfulSource !== source) {
        previousSuccessfulSource = lastSuccessfulSource;
      }
      lastSuccessfulSource = source;
    } else if (lastSuccessfulSource !== null) {
      // Invalid source must never replace the active expression.
      const restored = player.load(lastSuccessfulSource);
      if (!restored.success) {
        console.error("[BBT] Could not restore the last successful expression:", restored.error);
      }
    }

    if (statusElement) {
      if (result.success) {
        statusElement.textContent = "Expression compiled";
        statusElement.classList.remove("is-error");
      } else {
        const location = result.line ? ` (line ${result.line})` : "";
        statusElement.textContent = `Compile error${location}: ${result.error}`;
        statusElement.classList.add("is-error");
      }
    }

    return result;
  };

  const pending = loadQueue.then(compile, compile);
  loadQueue = pending.catch(error => {
    console.error("[BBT] Expression compilation failed unexpectedly:", error);
    if (statusElement) {
      statusElement.textContent = `Compile error: ${error?.message || error}`;
      statusElement.classList.add("is-error");
    }
  });
  return pending;
}
