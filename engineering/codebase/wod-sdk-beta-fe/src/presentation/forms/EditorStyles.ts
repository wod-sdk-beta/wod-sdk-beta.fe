// The frame the text editors share (`MarkdownEditor`, `JsonEditor`, `CodeEditor`). Internal.
import { tv } from '../../foundation/styles';

/** Builds the frame an editor draws around its toolbar and panes. */
export const editorSurfaceVariants = tv({
  base: 'flex overflow-hidden rounded-md border border-input bg-card text-card-foreground shadow-sm',
  variants: {
    isInvalid: { true: 'border-destructive' },
    isDisabled: { true: 'opacity-60' },
  },
});

/** Contains the bar above an editor's panes. */
export const EditorToolbarClass = 'flex items-center gap-1 border-b border-border bg-muted/40 px-2 py-1';
