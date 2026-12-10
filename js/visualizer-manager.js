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
function recreateVisualizer() {
  visualizer?.destroy();
  const isOff = typeSelect.value === "none";
  visualizerCard?.classList.toggle("is-off", isOff);
  visualizer = (factories[typeSelect.value] || factories.waveform)();
  visualizer?.resize?.(bufferSize);
  visualizer?.start();
  updateBufferControls();
}

typeSelect.addEventListener("change", recreateVisualizer);
moreButton.addEventListener("click", () => { bufferSize = Math.min(2 ** 18, bufferSize * 2); visualizer?.resize?.(bufferSize); updateBufferControls(); });
lessButton.addEventListener("click", () => { bufferSize = Math.max(256, bufferSize / 2); visualizer?.resize?.(bufferSize); updateBufferControls(); });
recreateVisualizer();
