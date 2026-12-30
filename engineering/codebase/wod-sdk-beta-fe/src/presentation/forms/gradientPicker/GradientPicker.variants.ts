import { tv } from '../../../foundation/styles';

/** Contains the classes of the gradient editor's frame, rows and actions. */
export const gradientPickerVariants = tv({
  slots: {
    root: 'flex flex-col gap-3 rounded-md border border-border bg-card p-3 text-card-foreground shadow-sm readonly:bg-muted readonly:text-muted-foreground',
    swatch:
      'h-7 w-10 cursor-pointer rounded-sm border border-input bg-background readonly:cursor-default disabled:cursor-not-allowed',
    remove:
      'inline-flex h-7 w-7 items-center justify-center rounded text-destructive-soft-foreground hover:bg-destructive-soft active:bg-destructive-soft disabled:pointer-events-none disabled:opacity-40',
    add: 'inline-flex h-8 w-full items-center justify-center gap-1 rounded-md border border-dashed border-border text-xs text-muted-foreground hover:bg-muted active:bg-muted hover:text-foreground active:text-foreground disabled:pointer-events-none disabled:opacity-40',
  },
  variants: {
    isDisabled: {
      true: { root: 'opacity-60' },
    },
  },
});
