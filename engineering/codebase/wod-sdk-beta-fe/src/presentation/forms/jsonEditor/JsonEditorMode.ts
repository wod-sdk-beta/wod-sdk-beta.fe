/** Defines how a JSON editor shows its document. */
export const JsonEditorMode = {
  /** Refers to a tree of collapsible nodes. */
  Tree: 'tree',
  /** Refers to the source text. */
  Text: 'text',
} as const;

export type JsonEditorMode = (typeof JsonEditorMode)[keyof typeof JsonEditorMode];
