# Architecture

Bytebeat Tiny is a dependency-free browser application built with native HTML, CSS, and JavaScript ES modules.

## Application layers

- `index.html` — semantic application shell and stable UI element IDs.
- `css/style.css` — Material 3-inspired design tokens, surfaces, responsive layout, controls, and dialogs.
- `css/editor.css` — code-editor layout and overlay behavior.
- `css/syntax.css` — syntax-highlighting color tokens for both themes.
- `js/main.js` — application composition root: creates the editor, initializes theme and UI controllers, restores shared source, and observes canvas size.
- `js/app/theme.js` — theme selection, system preference fallback, and persistence.
- `js/app/share-state.js` — UTF-8-safe encoding and decoding of source code in the URL hash.
- `js/ui.js` — UI controller composition.
- `js/ui/playback-controls.js` — playback, sample position, and volume interactions.
- `js/ui/export-controller.js` — export dialog and Web Worker lifecycle.
- `js/player-manager.js` — shared player instance and source loading.
- `js/visualizer-manager.js` — visualizer selection, buffer controls, and lifecycle.
- `js/editor/` — editor, history, and lexer.
- `js/visualizer/` — waveform, FFT, and shared visualization primitives.
- `js/export/` — background rendering and WAV encoding.

## UI and theming

The interface follows Material Design 3 principles using CSS custom properties rather than a runtime UI framework. The `data-theme` attribute on the document root selects the light or dark token set. The user's explicit choice is stored in local storage; when no choice exists, the operating-system preference is used.

The visualizer reads theme tokens from CSS, so its waveform and spectrum colors remain legible in both themes.

## Runtime flow

1. `main.js` initializes the theme and creates the editor.
2. The editor's input event sends source to the player manager and updates the shareable URL with a short debounce.
3. Playback controls initialize the audio player on startup and update its state through the player manager.
4. The visualizer manager owns the selected visualizer instance and its animation lifecycle.
5. Audio export runs in a module Web Worker, keeping rendering work away from the UI thread.

## Development notes

- Serve the repository through a local HTTP server. ES modules and module workers should not be tested by opening `index.html` as a `file://` URL.
- Keep audio rendering and parsing in `bbt.js`; UI modules should orchestrate it rather than duplicate its logic.
- Keep DOM access close to the controller responsible for the corresponding UI.
- Preserve existing element IDs when changing the UI unless the related controller is updated in the same change.
- Verify playback, reverse playback, seeking, share URLs, both visualizers, theme persistence, code download, and WAV export after UI changes.
