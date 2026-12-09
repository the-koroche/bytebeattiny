import { EditorState, StateEffect, StateField } from "@codemirror/state";
import {
  Decoration, EditorView, drawSelection, highlightActiveLine,
  highlightActiveLineGutter, highlightSpecialChars, keymap, lineNumbers,
  rectangularSelection
} from "@codemirror/view";
import { defaultKeymap, history, historyKeymap, indentWithTab } from "@codemirror/commands";
import {
  bracketMatching, defaultHighlightStyle, HighlightStyle, foldGutter, foldKeymap,
  indentOnInput, syntaxHighlighting, syntaxTree
} from "@codemirror/language";
import { tags } from "@lezer/highlight";
import { javascript } from "@codemirror/lang-javascript";

const DEFAULT_CODE = `// Bytebeat Tiny — Live Editor (bbt.js)
// Docs: https://github.com/the-koroche/bytebeattiny

/*! 8000 bytebeat infix */
//  │    │        └─ Notation: infix [ifx|js] | postfix [rpn] | prefix [pre]
//  │    └────────── Type: bytebeat [bb] | floatbeat [fb]* | signbeat [sb] | funcbeat [fun]
//  └─────────────── Rate: 8000 | 8k (=8000) | 44k1 (=44100)

t & t >> 8
// ((t >> 10) & 42) * t
// -(t & t >> 8) | -(t >> 4) | t * t
// t * (t % (t / (t >> 9 | t >> 13)))`;

const setErrorDecorations = StateEffect.define();
const errorLineField = StateField.define({
  create: () => Decoration.none,
  update(decorations, transaction) {
    decorations = decorations.map(transaction.changes);
    for (const effect of transaction.effects) {
      if (!effect.is(setErrorDecorations)) continue;
      const diagnostic = effect.value;
      if (!diagnostic?.line) return Decoration.none;
      const line = transaction.state.doc.line(Math.max(1, Math.min(diagnostic.line, transaction.state.doc.lines)));
      return Decoration.set([
        Decoration.line({
          class: "cm-compiler-error-line",
          attributes: { title: diagnostic.message || "Compilation error" }
        }).range(line.from)
      ]);
    }
    return decorations;
  },
  provide: field => EditorView.decorations.from(field)
});

const codeHighlightStyle = HighlightStyle.define([
  { tag: tags.keyword, color: "var(--syntax-keyword)", fontWeight: "600" },
  { tag: tags.controlKeyword, color: "var(--syntax-control)", fontWeight: "600" },
  { tag: tags.definitionKeyword, color: "var(--syntax-control)", fontWeight: "600" },
  { tag: tags.operatorKeyword, color: "var(--syntax-control)" },
  { tag: tags.string, color: "var(--syntax-string)" },
  { tag: tags.number, color: "var(--syntax-number)" },
  { tag: tags.bool, color: "var(--syntax-boolean)" },
  { tag: tags.null, color: "var(--syntax-boolean)" },
  { tag: tags.comment, color: "var(--syntax-comment)", fontStyle: "italic" },
  { tag: tags.variableName, color: "var(--syntax-identifier)" },
  { tag: tags.function(tags.variableName), color: "var(--syntax-function)" },
  { tag: tags.propertyName, color: "var(--syntax-property)" },
  { tag: tags.operator, color: "var(--syntax-operator)" },
  { tag: tags.punctuation, color: "var(--syntax-punctuation)" },
  { tag: tags.bracket, color: "var(--syntax-bracket)" }
]);

const editorTheme = EditorView.theme({
  "&": {
    height: "100%",
    color: "var(--editor-ink)",
    backgroundColor: "var(--editor-bg)",
    fontSize: "13px"
  },
  ".cm-scroller": {
    overflow: "auto",
    fontFamily: "var(--font-code)",
    lineHeight: "1.7",
    scrollbarWidth: "thin"
  },
  ".cm-content": { padding: "18px 0", caretColor: "var(--primary)" },
  ".cm-line": { padding: "0 18px" },
  ".cm-gutters": {
    backgroundColor: "var(--editor-bg)",
    color: "var(--text-dim)",
    border: "none",
    borderRight: "1px solid var(--outline-soft)"
  },
  ".cm-activeLine": { backgroundColor: "var(--editor-line)" },
  ".cm-activeLineGutter": { color: "var(--primary)" },
  ".cm-cursor, .cm-dropCursor": { borderLeftColor: "var(--primary)" },
  "&.cm-focused .cm-selectionBackground, .cm-selectionBackground": {
    backgroundColor: "color-mix(in srgb, var(--primary) 28%, transparent)"
  },
  ".cm-foldGutter": { width: "14px" },
  ".cm-compiler-error-line": {
    backgroundColor: "color-mix(in srgb, var(--error) 11%, transparent)",
    boxShadow: "inset 3px 0 0 var(--error)"
  },
  ".cm-tooltip": {
    backgroundColor: "var(--surface-high)",
    color: "var(--text)",
    border: "1px solid var(--outline)"
  }
});

export class CodeEditor {
  constructor(container) {
    this.container = container;
    this.changeListeners = new Set();
    this.container.replaceChildren();

    const state = EditorState.create({
      doc: DEFAULT_CODE,
      extensions: [
        lineNumbers(),
        highlightActiveLineGutter(),
        highlightActiveLine(),
        highlightSpecialChars(),
        drawSelection(),
        rectangularSelection(),
        history(),
        foldGutter(),
        indentOnInput(),
        bracketMatching(),
        javascript(),
        syntaxHighlighting(defaultHighlightStyle),
        syntaxHighlighting(codeHighlightStyle),
        errorLineField,
        editorTheme,
        EditorView.lineWrapping,
        EditorState.tabSize.of(4),
        keymap.of([...defaultKeymap, ...historyKeymap, ...foldKeymap, indentWithTab]),
        EditorView.updateListener.of(update => {
          if (update.docChanged) {
            const value = update.state.doc.toString();
            for (const listener of this.changeListeners) listener(value);
          }
        })
      ]
    });

    this.view = new EditorView({ state, parent: this.container });
  }

  get value() {
    return this.view.state.doc.toString();
  }

  set value(source) {
    this.view.dispatch({
      changes: { from: 0, to: this.view.state.doc.length, insert: String(source ?? "") },
      effects: setErrorDecorations.of(null)
    });
  }

  onChange(listener) {
    this.changeListeners.add(listener);
    return () => this.changeListeners.delete(listener);
  }

  setError(diagnostic) {
    if (!diagnostic) {
      this.view.dispatch({ effects: setErrorDecorations.of(null) });
      return;
    }

    // Prefer a precise location reported by bbt.js (for example, a bad /*! directive).
    // Otherwise use CodeMirror's JavaScript parser location when available.
    let line = Number.isInteger(diagnostic.line) ? diagnostic.line : null;
    if (!line) {
      syntaxTree(this.view.state).iterate({
        enter: node => {
          if (line === null && node.type.isError) {
            line = this.view.state.doc.lineAt(node.from).number;
          }
        }
      });
    }

    this.view.dispatch({
      effects: setErrorDecorations.of(line ? {
        line,
        message: diagnostic.error || "Compilation error"
      } : null)
    });
  }

  focus() {
    this.view.focus();
  }

  destroy() {
    this.view.destroy();
    this.changeListeners.clear();
  }
}
