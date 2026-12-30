import { FocusRing, tv } from '../../../foundation/styles';
import { ReadOnlyLook } from '../InputStyles';

/** Builds the button that records a shortcut. */
export const keyboardShortcutPickerVariants = tv({
  base: [
    'inline-flex h-9 items-center gap-2 rounded-md border border-input bg-background px-3 text-sm transition-colors hover:bg-muted active:bg-muted disabled:cursor-not-allowed disabled:opacity-60',
    FocusRing.Ring,
    ReadOnlyLook,
    'readonly:hover:border-input readonly:active:border-input',
  ],
  variants: {
    isRecording: { true: 'border-primary bg-primary-soft text-primary-soft-foreground' },
  },
});
