import { downloadFile, getDateFilename } from "./download-file.js";
import { setupPlaybackControls } from "./ui/playback-controls.js";
import { setupExportController } from "./ui/export-controller.js";

export function setupUI(codeEditor) {
  setupPlaybackControls(codeEditor);
  setupExportController(codeEditor);

  const downloadButton = document.querySelector("#download-code-button");
  downloadButton?.addEventListener("click", () => {
    const source = codeEditor.value;
    downloadFile(
      "text/javascript;charset=utf-8",
      `bytebeat-${getDateFilename()}.js`,
      source
    );
  });
}
