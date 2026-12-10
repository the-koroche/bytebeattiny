import { player } from "./player-manager.js";
import { WaveformVisualizer } from "./visualizer/waveform.js";
import { FFTVisualizer } from "./visualizer/fft.js";

const canvas = document.querySelector("#visualizer");
const typeSelect = document.querySelector("#visualizer-type");
const lessButton = document.querySelector("#visualizer-less");
const moreButton = document.querySelector("#visualizer-more");
const sizeOutput = document.querySelector("#visualizer-buffer-size");
const visualizerCard = document.querySelector(".visualizer-card");

let visualizer = null;
let bufferSize = 8192;
const factories = {
  none: () => null,
  fft: () => new FFTVisualizer(canvas, player),
  waveform: () => new WaveformVisualizer(canvas, player)
};

export function getVisualizer() { return visualizer; }
export function resizeVisualizerCanvas() { visualizer?.render?.(true); }

function updateBufferControls() {
  sizeOutput.textContent = `2^${Math.round(Math.log2(bufferSize))}`;
  lessButton.disabled = bufferSize <= 256;
  moreButton.disabled = bufferSize >= 2 ** 18;
}
function animateVisualizerLayout(isOff) {
  if (!visualizerCard || window.matchMedia("(max-width: 900px)").matches === false) {
    visualizerCard?.classList.toggle("is-off", isOff);
    return;
  }

  const transportCard = document.querySelector(".transport-card");
  const elements = [visualizerCard, transportCard].filter(Boolean);
  const firstRects = elements.map(element => element.getBoundingClientRect());

  visualizerCard.classList.toggle("is-off", isOff);

  const lastRects = elements.map(element => element.getBoundingClientRect());
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  elements.forEach((element, index) => {
    const first = firstRects[index];
    const last = lastRects[index];
    const deltaX = first.left - last.left;
    const deltaY = first.top - last.top;
    if (Math.abs(deltaX) < 1 && Math.abs(deltaY) < 1) return;

    element.animate(
      [
        { transform: `translate(${deltaX}px, ${deltaY}px)` },
        { transform: "translate(0, 0)" }
      ],
      { duration: 420, easing: "cubic-bezier(.2, 0, 0, 1)" }
    );
  });
}

function recreateVisualizer() {
  visualizer?.destroy();
  const isOff = typeSelect.value === "none";
  if (visualizerCard?.classList.contains("is-off") !== isOff) {
    animateVisualizerLayout(isOff);
  } else {
    visualizerCard?.classList.toggle("is-off", isOff);
  }
  visualizer = (factories[typeSelect.value] || factories.waveform)();
  visualizer?.resize?.(bufferSize);
  visualizer?.start();
  updateBufferControls();
}
typeSelect.addEventListener("change", recreateVisualizer);
moreButton.addEventListener("click", () => { bufferSize = Math.min(2 ** 18, bufferSize * 2); visualizer?.resize?.(bufferSize); updateBufferControls(); });
lessButton.addEventListener("click", () => { bufferSize = Math.max(256, bufferSize / 2); visualizer?.resize?.(bufferSize); updateBufferControls(); });
recreateVisualizer();
