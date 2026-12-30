import React, { useEffect, useMemo, useRef } from 'react';
import CodeMirror, { type ReactCodeMirrorRef } from '@uiw/react-codemirror';
import { javascript } from '@codemirror/lang-javascript';
import { RangeSet, StateEffect, StateField } from '@codemirror/state';
import { Decoration, EditorView, keymap, type DecorationSet } from '@codemirror/view';
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language';
import { tags } from '@lezer/highlight';
import { AlertTriangle, Check, FileCode2, FileUp, Play, RotateCcw, X } from 'lucide-react';
import { AVAILABLE_MODULES } from '../runtime/evaluateModule';
import { CODE_TEMPLATES, type CodeTemplate } from '../templates';

export interface EditorErrorInfo {
  kind: 'syntax' | 'runtime';
  message: string;
  line?: number | null;
  column?: number | null;
  lineText?: string | null;
}

interface CodeEditorPaneProps {
  code: string;
  onChange: (value: string) => void;
  onApply: () => void;
  /** Dipanggil saat code ditempel atau file dibuka: langsung diterapkan ke preview. */
  onReplace: (value: string) => void;
  onSelectTemplate: (template: CodeTemplate) => void;
  isDirty: boolean;
  isCompiling: boolean;
  compileDurationMs: number | null;
  error: EditorErrorInfo | null;
  onDismissError: () => void;
}

const setErrorLine = StateEffect.define<number | null>();
const errorLineField = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(value, tr) {
    let next = value.map(tr.changes);
    for (const effect of tr.effects) {
      if (!effect.is(setErrorLine)) continue;
      const line = effect.value;
      next =
        line === null || line < 1 || line > tr.state.doc.lines
          ? Decoration.none
          : RangeSet.of([
              Decoration.line({ class: 'cm-error-line' }).range(tr.state.doc.line(line).from),
            ]);
    }
    return next;
  },
  provide: (field) => EditorView.decorations.from(field),
});

export const workbenchTheme = EditorView.theme(
  {
    '&': {
      backgroundColor: '#0E1014',
      color: '#E5E8EE',
      height: '100%',
    },
    '.cm-content': {
      caretColor: '#FF4D2E',
      padding: '14px 0',
    },
    '.cm-cursor, .cm-dropCursor': {
      borderLeftColor: '#FF4D2E',
      borderLeftWidth: '2px',
    },
    '&.cm-focused .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection': {
      backgroundColor: 'rgba(255, 77, 46, 0.22)',
    },
    '.cm-activeLine': {
      backgroundColor: 'rgba(255, 255, 255, 0.03)',
    },
    '.cm-gutters': {
      backgroundColor: '#0B0C0E',
      color: '#525866',
      borderRight: '1px solid #1E222B',
      minWidth: '46px',
    },
    '.cm-activeLineGutter': {
      backgroundColor: '#14171D',
      color: '#C7CCD6',
    },
    '.cm-foldPlaceholder': {
      backgroundColor: '#1B1F27',
      border: '1px solid #2A303C',
      color: '#9AA1AE',
    },
  },
  { dark: true }
);

export const workbenchHighlight = syntaxHighlighting(
  HighlightStyle.define([
    { tag: tags.keyword, color: '#FF7B5C' },
    { tag: [tags.name, tags.deleted, tags.character, tags.macroName], color: '#E5E8EE' },
    { tag: [tags.function(tags.variableName), tags.labelName], color: '#7DD3FC' },
    { tag: [tags.propertyName], color: '#93C5FD' },
    { tag: [tags.color, tags.constant(tags.name), tags.standard(tags.name)], color: '#FDBA74' },
    { tag: [tags.definition(tags.name), tags.separator], color: '#E5E8EE' },
    { tag: [tags.typeName, tags.className, tags.changed, tags.annotation, tags.modifier, tags.self, tags.namespace], color: '#FDE047' },
    { tag: [tags.number, tags.bool], color: '#FDBA74' },
    { tag: [tags.string, tags.special(tags.string)], color: '#86EFAC' },
    { tag: [tags.operator, tags.operatorKeyword, tags.url, tags.escape, tags.regexp], color: '#94A3B8' },
    { tag: [tags.comment], color: '#5A6270', fontStyle: 'italic' },
    { tag: [tags.tagName], color: '#FDA4AF' },
    { tag: [tags.attributeName], color: '#FDBA74' },
  ])
);

export const CodeEditorPane: React.FC<CodeEditorPaneProps> = ({
  code,
  onChange,
  onApply,
  onReplace,
  onSelectTemplate,
  isDirty,
  isCompiling,
  compileDurationMs,
  error,
  onDismissError,
}) => {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const editorRef = useRef<ReactCodeMirrorRef | null>(null);

  // Sorot baris yang salah dan gulir ke sana.
  useEffect(() => {
    const view = editorRef.current?.view;
    if (!view) return;
    const line = error?.line ?? null;
    const valid = line !== null && line >= 1 && line <= view.state.doc.lines;
    view.dispatch({
      effects: [
        setErrorLine.of(valid ? line : null),
        ...(valid ? [EditorView.scrollIntoView(view.state.doc.line(line).from, { y: 'center' })] : []),
      ],
    });
  }, [error]);

  const extensions = useMemo(
    () => [
      errorLineField,
      javascript({ jsx: true, typescript: true }),
      workbenchTheme,
      workbenchHighlight,
      keymap.of([
        {
          key: 'Mod-Enter',
          run: () => {
            onApply();
            return true;
          },
        },
        {
          key: 'Mod-s',
          run: () => {
            onApply();
            return true;
          },
        },
      ]),
    ],
    [onApply]
  );

  return (
    <div className="flex h-full min-h-0 flex-col bg-[#0E1014]">
      {/* Editor Toolbar */}
      <div className="flex min-h-11 shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[#222630] bg-[#111317] px-3 py-1.5">
        <div className="flex items-center gap-2.5">
          <FileCode2 className="h-4 w-4 text-[#8E95A3]" />
          <span className="font-mono-tech text-xs font-medium text-[#ECEEF2]">
            Composition.tsx
          </span>
          {isDirty ? (
            <span className="border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 font-mono-tech text-[10px] tracking-wider text-amber-300 uppercase">
              Modified
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 font-mono-tech text-[10px] tracking-wider text-emerald-300 uppercase">
              <Check className="h-2.5 w-2.5" />
              Synced{compileDurationMs !== null ? ` · ${compileDurationMs}ms` : ''}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Load template"
            defaultValue=""
            onChange={(e) => {
              const tpl = CODE_TEMPLATES.find((t) => t.id === e.target.value);
              if (tpl) {
                onSelectTemplate(tpl);
              }
              e.target.value = '';
            }}
            className="h-7 border border-[#282D38] bg-[#161920] px-2 text-xs text-[#C7CCD6] outline-none hover:border-[#3A4150] focus:border-[#FF4D2E]"
          >
            <option value="" disabled>
              Load Template...
            </option>
            {(['roblox', 'umum'] as const).map((group) => (
              <optgroup key={group} label={group === 'roblox' ? 'Roblox-HD' : 'Umum'}>
                {CODE_TEMPLATES.filter((t) => t.group === group).map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>

          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            title="Buka satu file .tsx"
            className="inline-flex h-7 items-center gap-1.5 border border-[#282D38] bg-[#161920] px-2.5 text-xs text-[#C7CCD6] transition-colors hover:border-[#3A4150] hover:text-white"
          >
            <FileUp className="h-3.5 w-3.5" />
            <span>Buka .tsx</span>
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".tsx,.ts,.jsx,.js,.txt"
            hidden
            aria-label="Buka file .tsx"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void file.text().then(onReplace);
              e.target.value = '';
            }}
          />

          <button
            type="button"
            onClick={() => onSelectTemplate(CODE_TEMPLATES[0])}
            title="Reset to default template"
            className="inline-flex h-7 items-center gap-1.5 border border-[#282D38] bg-[#161920] px-2.5 text-xs text-[#C7CCD6] transition-colors hover:border-[#3A4150] hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>

          <button
            type="button"
            onClick={onApply}
            disabled={isCompiling}
            className="inline-flex h-7 items-center gap-1.5 border border-[#ECEEF2] bg-[#ECEEF2] px-3 text-xs font-semibold text-[#0B0C0E] transition-colors hover:bg-white disabled:opacity-50"
          >
            <Play className="h-3 w-3 fill-current" />
            <span>{isCompiling ? 'Compiling...' : 'Apply / Update Preview'}</span>
          </button>
        </div>
      </div>

      {/* CodeMirror Surface */}
      <div className="min-h-0 flex-1 overflow-hidden">
        <CodeMirror
          ref={editorRef}
          value={code}
          height="100%"
          className="h-full"
          extensions={extensions}
          onChange={(value, viewUpdate) => {
            onChange(value);
            if (viewUpdate.transactions.some((t) => t.isUserEvent('input.paste'))) onReplace(value);
          }}
          basicSetup={{
            lineNumbers: true,
            highlightActiveLineGutter: true,
            foldGutter: true,
            dropCursor: true,
            allowMultipleSelections: true,
            indentOnInput: true,
            bracketMatching: true,
            closeBrackets: true,
            autocompletion: true,
            highlightActiveLine: true,
          }}
        />
      </div>

      {/* Error Console Drawer */}
      {error && (
        <div className="shrink-0 border-t border-red-500/40 bg-[#170F12] px-3.5 py-2.5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 flex-1 items-start gap-2.5">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono-tech text-[11px] font-semibold tracking-wider text-red-400 uppercase">
                    {error.kind === 'syntax' ? 'TSX Syntax Error' : 'Runtime Error'}
                  </span>
                  {error.line != null && (
                    <span className="border border-red-500/30 bg-red-500/10 px-1.5 py-0.5 font-mono-tech text-[11px] text-red-300">
                      Ln {error.line}
                      {error.column != null ? `, Col ${error.column}` : ''}
                    </span>
                  )}
                </div>
                <p className="mt-1 font-mono-tech text-xs leading-relaxed break-words text-red-200">
                  {error.message}
                </p>
                {error.lineText && (
                  <pre className="mt-1.5 overflow-x-auto border border-red-500/20 bg-[#0D090B] px-2.5 py-1.5 font-mono-tech text-[11px] text-red-300">
                    {error.lineText}
                  </pre>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={onDismissError}
              aria-label="Dismiss error"
              className="p-1 text-red-300/70 hover:text-red-200"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Footer Shortcut Hint */}
      <div className="flex h-7 shrink-0 items-center justify-between border-t border-[#1E222B] bg-[#0B0C0E] px-3 font-mono-tech text-[11px] text-[#666E7D]">
        <span className="truncate" title={AVAILABLE_MODULES.join(', ')}>
          Import: remotion · @workbench/roblox · @workbench/tts · three · @remotion/* · lucide-react
        </span>
        <span className="shrink-0">Ctrl+S / Ctrl+Enter untuk apply</span>
      </div>
    </div>
  );
};
