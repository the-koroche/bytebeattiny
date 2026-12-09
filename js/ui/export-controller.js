import { downloadFile, getDateFilename } from "../download-file.js";

export function setupExportController(codeEditor) {
  const worker = new Worker(new URL("../export/export-worker.js", import.meta.url), { type: "module" });
  const overlay = document.querySelector("#export-sound-overlay");
  const openButton = document.querySelector("#export-sound-button");
  const cancelButton = document.querySelector("#export-cancel");
  const confirmButton = document.querySelector("#export-sound");
  const speedInput = document.querySelector("#export-speed");
  const startInput = document.querySelector("#export-range-start");
  const endInput = document.querySelector("#export-range-end");
  const progressBar = document.querySelector("#export-progress-bar");
  const progressValue = document.querySelector("#export-progress-value");

  const close = () => { overlay.hidden = true; openButton?.focus(); };
  openButton?.addEventListener("click", () => { overlay.hidden = false; speedInput?.focus(); });
  cancelButton?.addEventListener("click", close);
  overlay?.addEventListener("click", event => { if (event.target === overlay) close(); });
  document.addEventListener("keydown", event => { if (event.key === "Escape" && !overlay.hidden) close(); });

  worker.addEventListener("message", event => {
    const message = event.data;
    if (message.type === "progress") {
      const percent = Math.max(0, Math.min(100, Number(message.percent) || 0));
      progressBar.value = percent;
      progressValue.textContent = `${Math.round(percent)}%`;
    } else if (message.type === "done") {
      downloadFile("audio/wav", `${getDateFilename()}.wav`, new Blob([message.wav], { type: "audio/wav" }));
      confirmButton.disabled = false;
      close();
    } else if (message.type === "error") {
      confirmButton.disabled = false;
      progressValue.textContent = "Failed";
      console.error("Audio export failed:", message.message);
      window.alert(`Export failed: ${message.message}`);
    }
  });
  worker.addEventListener("error", event => {
    confirmButton.disabled = false;
    window.alert(`Export worker failed: ${event.message}`);
  });

  confirmButton?.addEventListener("click", event => {
    event.preventDefault();
    const speed = Number.parseFloat(speedInput.value);
    const start = Number.parseInt(startInput.value, 10);
    const end = Number.parseInt(endInput.value, 10);
    if (!Number.isFinite(speed) || speed === 0) { speedInput.setCustomValidity("Speed must be a non-zero number."); speedInput.reportValidity(); return; }
    speedInput.setCustomValidity("");
    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) { endInput.setCustomValidity("End t must be greater than start t."); endInput.reportValidity(); return; }
    endInput.setCustomValidity("");
    progressBar.value = 0; progressValue.textContent = "0%";
    confirmButton.disabled = true;
    worker.postMessage({ source: codeEditor.value, speed, start, end });
  });
}
