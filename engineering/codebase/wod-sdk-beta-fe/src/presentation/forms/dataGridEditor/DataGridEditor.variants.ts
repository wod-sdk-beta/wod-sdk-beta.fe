import { FocusRing, tv } from '../../../foundation/styles';

/** Contains the frame that scrolls the table. */
export const DataGridEditorClass = 'overflow-auto rounded-md border border-border bg-card text-sm';

/** Contains the table, which holds the keyboard focus of the whole grid. */
export const DataGridEditorTableClass = ['w-full border-collapse focus-visible:ring-inset', FocusRing.Ring];

/** Builds one heading. */
export const dataGridHeaderVariants = tv({
  base: 'border-b border-border font-medium text-muted-foreground',
  variants: { isCompact: { true: 'px-2 py-1', false: 'px-3 py-2' } },
});

/** Builds one cell. */
export const dataGridCellVariants = tv({
  base: 'relative whitespace-nowrap',
  variants: {
    isCompact: { true: 'px-2 py-1', false: 'px-3 py-2' },
    isActive: { true: 'bg-primary-soft/40 ring-2 ring-inset ring-primary' },
    isEditable: { true: 'cursor-cell', false: 'cursor-default' },
  },
});

/** Builds the control that edits a cell in place. */
export const cellEditorVariants = tv({
  base: 'h-7 w-full rounded-sm border border-input bg-background px-2 text-sm pointer-coarse:text-base outline-hidden focus-visible:ring-2 focus-visible:ring-ring',
  variants: {
    isInvalid: { true: 'border-destructive-soft-foreground focus-visible:ring-destructive-soft-foreground' },
  },
});
