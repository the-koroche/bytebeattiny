# Bytebeat Tiny

**A lightweight, browser-based bytebeat editor and audio player.**

Bytebeat Tiny lets you write bytebeat expressions, hear them immediately, inspect the generated signal, and export your work as WAV audio. It runs in the browser and is built with native HTML, CSS, and JavaScript ES modules — there is no build step or package installation required.

## Features

- **Live expression editor** powered by CodeMirror 6, with JavaScript syntax highlighting and editing history.
- **Multiple bytebeat formats:** Bytebeat, Signbeat, Floatbeat, and Funcbeat.
- **Expression notations:** regular JavaScript infix expressions, Reverse Polish Notation (postfix), and Polish Notation (prefix).
- **Playback controls:** play, pause, stop, rewind, reverse playback, speed adjustment, sample-position editing, seeking, and volume control.
- **Signal visualizers:** waveform and frequency spectrum views, with an adjustable visualization buffer.
- **WAV export:** render a selected sample range in a background Web Worker and download it as a WAV file.
- **Shareable URLs:** the current source can be encoded into the URL hash and shared with someone else.
- **Light and dark themes:** follows the system preference by default and remembers your selection.
- **Code download:** save the current expression as a local text file.

## Getting started

### Try it online

Open the project's GitHub Pages deployment if one is configured for this repository. Otherwise, run it locally using the instructions below.

### Run locally

You do not need Node.js, npm, or a build tool. You only need Python 3 (or another static HTTP server).

1. Clone the repository:

   ```bash
   git clone https://github.com/the-koroche/bytebeattiny.git
   cd bytebeattiny
   ```

2. Start a local HTTP server:

   ```bash
   python -m http.server 8000
   ```

   On some systems, the command may be `python3 -m http.server 8000`.

3. Open **http://localhost:8000** in a modern browser.

> **Important:** Do not open `index.html` directly using a `file://` URL. JavaScript ES modules and module workers require the project to be served over HTTP(S).

The editor's CodeMirror modules and the Material web styles are loaded from CDNs, so an internet connection is required for those external resources.

## How to use

1. Open Bytebeat Tiny in your browser.
2. Enter a bytebeat expression in the editor. The default format is a standard JavaScript bytebeat expression using the variable `t`.
3. Press **Play** to listen. Changes are compiled as you edit; if a new expression is invalid, the last successfully loaded expression is kept playing.
4. Use the playback controls to pause, stop, rewind, reverse playback, change playback speed, or move to a particular sample.
5. Choose **Waveform** or **Spectrum** in the visualizer selector to inspect the signal. Choose **Off** to disable visualization.
6. Adjust the volume with the volume slider.
7. Select **Export** to render a sample range and save it as a WAV file.
8. Use **Download** to save the source expression, or copy the page URL to share the current code.

### The time variable

In regular Bytebeat and Floatbeat expressions, `t` represents the current sample index. The expression is evaluated for successive values of `t`.

For example:

```js
(t * 5 & (t >> 7)) | (t >> 3)
```

This is a simple bytebeat expression. Try changing the constants and operators to explore different rhythms and timbres.

## Source directives

You can place an optional Bytebeat directive at the beginning of the editor content. Directives use a preserved block comment starting with `/*!` and ending with `*/`.

The directive controls the sample rate, output type, and expression notation. Without a directive, the defaults are:

| Setting | Default |
| --- | --- |
| Sample rate | `8000` Hz |
| Type | `bytebeat` |
| Notation | `infix` |

### Compact syntax

The compact form accepts a sample rate, type, and notation as whitespace- or comma-separated tokens:

```js
/*! 8k bytebeat infix */
(t * 5 & (t >> 7)) | (t >> 3)
```

The sample rate can be written as a number in Hz (for example, `8000`), a decimal number, or a value with a `k` suffix (for example, `8k` or `44.1k`).

### Object syntax

The object form uses the keys `sampleRate`, `type`, and `notation`:

```js
/*!
{
  sampleRate: "44.1k",
  type: "floatbeat",
  notation: "infix"
}
*/
Math.sin(t * 0.05) * 0.5
```

The object directive accepts JSON-like key/value syntax. The sample-rate value may be a number or a supported string such as `"44.1k"`.

### Supported output types

| Type | Description |
| --- | --- |
| `bytebeat` | Unsigned 8-bit-style bytebeat output, normalized to the audio range. |
| `signbeat` | Signed bytebeat-style output. |
| `floatbeat` | Floating-point output, clamped to the range `-1` to `1`. |
| `funcbeat` | A JavaScript expression that returns a function. The function receives time in seconds and the selected sample rate. |

Aliases are also supported in directives: `bb`, `byte`, and `unsigned` for Bytebeat; `fb` and `float` for Floatbeat; `sb`, `sign`, and `signed` for Signbeat; `fun`, `func`, and `function` for Funcbeat.

### Supported notations

| Notation | Meaning | Example |
| --- | --- | --- |
| `infix` | Standard JavaScript expression | `(t * 5) & 255` |
| `postfix` | Reverse Polish Notation (RPN) | `t 5 * 255 &` |
| `prefix` | Polish Notation | `& * t 5 255` |

Notation aliases include `js` / `ifx`, `rpn` / `pox` / `post`, and `prx` / `pre`.

Funcbeat currently supports infix notation only.

## Sharing and privacy

The current source code is encoded into the page URL's hash (the part after `#code=`). This allows a project to be shared through a link without sending the expression to an application backend.

Anyone with the complete link can read the encoded source. Avoid putting secrets, personal information, or other sensitive content into expressions or share URLs.

## Project structure

```text
.
├── index.html                 # Application shell
├── bbt.js                     # Bytebeat parser, player, and offline renderer
├── ARCHITECTURE.md            # Architecture and development notes
├── css/
│   ├── style.css              # Main layout, components, and theme tokens
│   ├── editor.css             # Editor layout
│   └── syntax.css             # Syntax color styles
└── js/
    ├── main.js                # Application entry point
    ├── player-manager.js      # Player and source loading
    ├── visualizer-manager.js  # Visualizer lifecycle
    ├── editor/                # Code editor and lexer
    ├── visualizer/            # Waveform and spectrum rendering
    ├── export/                # Worker and WAV encoder
    ├── ui/                    # Playback and export controls
    └── app/                   # Theme and share-state handling
```

For a deeper explanation of the modules and runtime flow, see [ARCHITECTURE.md](ARCHITECTURE.md).

## Development

Bytebeat Tiny is intentionally kept simple: native browser modules, no bundler, and no package manager workflow.

When modifying the project:

- Serve it through a local HTTP server.
- Keep parsing and audio-rendering logic in `bbt.js`; UI modules should coordinate those features rather than reimplement them.
- Preserve the DOM element IDs used by the UI controllers, or update the corresponding controllers alongside the markup.
- Test playback, reverse playback, seeking, share URLs, both visualizers, theme persistence, source download, and WAV export after relevant changes.

## Technology

- HTML5, CSS, and native JavaScript ES modules
- Web Audio API and AudioWorklet for real-time audio
- Web Workers for WAV rendering/export
- CodeMirror 6 for the source editor
- Material Design 3-inspired interface and theming

## AI-assisted development transparency

AI tools were used during the development of this project. **OpenAI Codex and ChatGPT** assisted with parts of implementation, debugging, code review, refactoring, and documentation.

AI assistance is disclosed here for transparency. It does not replace human responsibility: project decisions, integration, and final acceptance remain with the project maintainer. As with any software, users and contributors should review changes and test the behavior that matters to them.

## License

This project is distributed under the **MIT License**. See the license notice in the source files for the applicable terms.
