import { tv } from '../../../foundation/styles';

/** Builds the editor's card. */
export const recurrenceEditorVariants = tv({
  base: 'flex flex-col gap-3 rounded-md border border-border bg-card p-4 text-card-foreground shadow-sm',
  variants: { isDisabled: { true: 'opacity-60' } },
});

/** Builds one weekday button. */
export const recurrenceWeekdayVariants = tv({
  base: 'inline-flex h-7 w-9 items-center justify-center rounded-md border text-xs font-medium transition-colors',
  variants: {
    isChecked: {
      true: 'border-primary bg-primary text-primary-foreground',
      false: 'border-input bg-background text-muted-foreground hover:bg-muted active:bg-muted',
    },
  },
});
