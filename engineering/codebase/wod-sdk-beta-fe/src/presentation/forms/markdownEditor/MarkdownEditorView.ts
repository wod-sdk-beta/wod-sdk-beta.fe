/** Defines the panes a Markdown editor shows. */
export const MarkdownEditorView = {
  /** Refers to the editor and the preview side by side. */
  Split: 'split',
  /** Refers to the editor alone. */
  Edit: 'edit',
  /** Refers to the rendered preview alone. */
  Preview: 'preview',
} as const;

export type MarkdownEditorView = (typeof MarkdownEditorView)[keyof typeof MarkdownEditorView];
