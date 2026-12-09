import { CodeEditor } from "./editor/editor.js";
import { setupUI } from "./ui.js";
import { loadCode } from "./player-manager.js";
import { initializeTheme } from "./app/theme.js";
import { readSharedCode, writeSharedCode } from "./app/share-state.js";
import { resizeVisualizerCanvas } from "./visualizer-manager.js";

// Initialize theme controls before editor setup so a UI initialization error
// cannot prevent the light/dark toggle from being wired.
initializeTheme();

const editorContainer = document.querySelector("#code-editor");
const statusElement = document.querySelector("#error-text");
if (!editorContainer) throw new Error('Missing required "#code-editor" element.');

const codeEditor = new CodeEditor(editorContainer);
setupUI(codeEditor);

let shareTimer = 0;
try {
  const sharedCode = readSharedCode();
  if (sharedCode !== null) codeEditor.value = sharedCode;
} catch (error) {
  statusElement.textContent = `Unable to load shared code: ${error.message}`;
  statusElement.classList.add("is-error");
}

function compileSource(source) {
  return loadCode(source, statusElement).then(result => {
    codeEditor.setError(!result.success);
    return result;
  });
}

codeEditor.onChange(source => {
  compileSource(source);
  window.clearTimeout(shareTimer);
  shareTimer = window.setTimeout(() => writeSharedCode(source), 120);
});

compileSource(codeEditor.value);

const canvas = document.querySelector("#visualizer");
const resizeCanvas = () => {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  const width = Math.max(1, Math.floor(canvas.clientWidth * ratio));
  const height = Math.max(1, Math.floor(canvas.clientHeight * ratio));
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
    resizeVisualizerCanvas();
  }
};
if ("ResizeObserver" in window) {
  new ResizeObserver(resizeCanvas).observe(canvas.parentElement);
} else {
  window.addEventListener("resize", resizeCanvas, { passive: true });
}
resizeCanvas();
