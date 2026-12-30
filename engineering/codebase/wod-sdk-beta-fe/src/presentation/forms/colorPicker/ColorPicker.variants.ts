import { FocusRing, tv } from '../../../foundation/styles';
import { ReadOnlyLook } from '../InputStyles';

/** Contains the classes of the colour picker's built-in triggers and its panel. */
export const colorPickerVariants = tv({
  slots: {
    framedTrigger: `inline-flex items-center gap-2 rounded-md border border-border bg-background px-2 py-1 text-sm transition-colors hover:border-border-strong active:border-border-strong ${FocusRing.Ring} disabled:cursor-not-allowed disabled:opacity-60 ${ReadOnlyLook} readonly:hover:border-border readonly:active:border-border`,
    swatchTrigger: 'readonly:cursor-default readonly:hover:shadow-none readonly:active:shadow-none',
    panel: 'flex w-64 flex-col gap-3',
  },
});
