import { setupPlaybackControls } from "./ui/playback-controls.js";
import { setupExportController } from "./ui/export-controller.js";

export function setupUI(codeEditor) {
  setupPlaybackControls(codeEditor);
  setupExportController(codeEditor);
}
