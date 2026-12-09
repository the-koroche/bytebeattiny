# Bytebeat Tiny

**Bytebeat creation, right in your browser.**

Bytebeat Tiny is a **lightweight web-based bytebeat studio** for writing, playing, visualizing, and exporting algorithmic audio. It combines a focused code editor with a clean **Material Design 3 (MD3)-inspired interface** — no installation, build system, or heavyweight framework required.

> **BYTEBEAT · MD3 · WEB · EXPORT · LIGHTWEIGHT**

## Why Bytebeat Tiny?

- **Bytebeat first** — write expressions and hear them immediately.
- **Material Design 3** — a consistent, responsive interface with light and dark themes.
- **Web-native** — runs in a modern browser using HTML, CSS, JavaScript modules, and Web Audio.
- **Export built in** — render a selected sample range and save it as a WAV file.
- **Lightweight by design** — no bundler, no application framework, no npm install, and no build step.

## Features

### Create bytebeat

- Live JavaScript expression editor powered by CodeMirror 6.
- Bytebeat, Signbeat, Floatbeat, and Funcbeat output types.
- Infix, postfix (RPN), and prefix expression notations.
- Configurable sample rate through source directives.
- Syntax highlighting, editing history, and compiler diagnostics.

### Play and explore

- Play, pause, stop, rewind, and reverse playback.
- Playback speed control and sample-accurate position seeking.
- Adjustable volume.
- Waveform and frequency spectrum visualizers.
- Keep the last successfully compiled expression playing when a new edit contains an error.

### Export and share

- Render a selected sample range to WAV in a background Web Worker.
- Download the current source code.
- Share an expression through a URL with the source encoded in its hash.

### Make it yours

- Light and dark themes.
- Uses the operating-system theme preference by default.
- Remembers the selected theme.

## Getting started

### Run locally

Bytebeat Tiny does not require Node.js, npm, or a build tool. You only need Python 3 or another static HTTP server.

1. Clone the repository:

   ```bash
   git clone https://github.com/the-koroche/bytebeattiny.git
   cd bytebeattiny
   ```

2. Start a local server:

   ```bash
   python -m http.server 8000
   ```

   If your system uses `python3`, run `python3 -m http.server 8000` instead.

3. Open **http://localhost:8000** in a modern browser.

**Important:** Do not open `index.html` directly through a `file://` URL. JavaScript ES modules and module workers need an HTTP(S) origin.

The CodeMirror modules and Material Web resources are loaded from CDNs, so an internet connection is required for those dependencies.

## Using the editor

1. Type a bytebeat expression into the editor. By default, the project uses a JavaScript expression with the variable `t`.
2. Press **Play** to start audio.
3. Edit the expression while it plays. If an edit fails to compile, the last successful expression remains active.
4. Use the playback controls to pause, stop, rewind, reverse, change speed, or seek to a sample position.
5. Select **Waveform** or **Spectrum** to inspect the generated signal. Select **Off** to disable the visualizer.
6. Adjust the volume with the volume slider.
7. Open **Export**, choose the sample range and speed, then render and download a WAV file.
8. Download the source or share the page URL to pass your expression to someone else.

### A first bytebeat

The variable `t` represents the current sample index in regular Bytebeat expressions.

Try this expression:

```js
(t * 5 & (t >> 7)) | (t >> 3)
```

Change the constants and operators to experiment with different patterns and timbres.

## Bytebeat directives

An optional directive can be placed at the beginning of the source. It uses a special block comment beginning with `/*!` and ending with `*/`.

The directive configures the sample rate, output type, and notation. Defaults:

| Setting | Default |
| --- | --- |
| Sample rate | `8000` Hz |
| Output type | `bytebeat` |
| Notation | `infix` |

### Compact form

Values can be provided as whitespace- or comma-separated tokens:

```js
/*! 8k bytebeat infix */
(t * 5 & (t >> 7)) | (t >> 3)
```

Sample rates may be specified in Hz (such as `8000`) or with a `k` suffix (such as `8k` or `44.1k`).

### Object form

The object form uses `sampleRate`, `type`, and `notation`:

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

The directive accepts JSON-like key/value syntax. The sample-rate value can be a number or a supported string such as `"44.1k"`.

### Output types

| Type | Description |
| --- | --- |
| `bytebeat` | Unsigned 8-bit-style output, normalized to the audio range. |
| `signbeat` | Signed bytebeat-style output. |
| `floatbeat` | Floating-point output clamped to `-1` through `1`. |
| `funcbeat` | An expression that returns a function receiving time in seconds and the selected sample rate. |

Supported aliases:

- Bytebeat: `bb`, `byte`, `unsigned`
- Signbeat: `sb`, `sign`, `signed`
- Floatbeat: `fb`, `float`
- Funcbeat: `fun`, `func`, `function`

### Expression notations

| Notation | Meaning | Example |
| --- | --- | --- |
| `infix` | Standard JavaScript expression | `(t * 5) & 255` |
| `postfix` | Reverse Polish Notation (RPN) | `t 5 * 255 &` |
| `prefix` | Polish Notation | `& * t 5 255` |

Notation aliases: `js` / `ifx` for infix, `rpn` / `pox` / `post` for postfix, and `prx` / `pre` for prefix.

**Funcbeat currently supports infix notation only.**

## Sharing and privacy

The current source is encoded in the URL hash (the part after `#code=`). This makes expressions shareable without sending their source to an application backend.

Anyone who has the full link can decode and read the source. Do not include passwords, secrets, or personal information in expressions or share URLs.

## Built with

| Technology | Purpose |
| --- | --- |
| HTML, CSS, JavaScript ES modules | Lightweight web application |
| Web Audio API and AudioWorklet | Real-time audio playback |
| Web Workers | Background WAV rendering |
| CodeMirror 6 | Source code editor |
| Material Design 3 principles | Interface and theming |

## Project structure

```text
.
├── index.html                 # Application shell
├── bbt.js                     # Bytebeat parser, player, and offline renderer
├── ARCHITECTURE.md            # Architecture and development notes
├── css/
│   ├── style.css              # Layout, components, and theme tokens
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

See [ARCHITECTURE.md](ARCHITECTURE.md) for a deeper explanation of the modules and runtime flow.

## Development

The project intentionally uses native browser technologies rather than a bundler or application framework.

When contributing:

- Run the project through a local HTTP server.
- Keep parsing and audio-rendering logic in `bbt.js`; UI modules should coordinate those features rather than duplicate them.
- Preserve DOM element IDs used by UI controllers, or update the relevant controllers alongside the markup.
- Test playback, reverse playback, seeking, share URLs, both visualizers, theme persistence, source download, and WAV export after relevant changes.

## AI-assisted development transparency

AI tools were used during this project's development. **OpenAI Codex and ChatGPT** assisted with parts of implementation, debugging, code review, refactoring, and documentation.

This is disclosed for transparency. AI assistance does not replace human responsibility: project decisions, integration, and final acceptance remain with the project maintainer. Contributors and users should review changes and test behavior relevant to their use.

## License

This project is distributed under the **MIT License**. See the license notice in the source files for the applicable terms.
