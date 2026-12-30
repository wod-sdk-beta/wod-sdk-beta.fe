import { FocusRing, Tone, tv } from '../../../foundation/styles';

/** Styles the read-mode text of an inline edit. */
export const editablePreviewVariants = tv({
  base: [
    'cursor-text rounded-sm px-1 py-0.5 text-sm text-foreground transition-colors hover:bg-muted active:bg-muted',
    FocusRing.Ring,
  ],
  variants: {
    isEmpty: { true: 'italic text-subtle-foreground' },
    isInteractive: { false: 'cursor-default hover:bg-transparent active:bg-transparent' },
  },
});

/** Styles the commit and discard buttons of an inline edit. */
export const editableButtonVariants = tv({
  base: ['inline-flex h-8 w-8 items-center justify-center rounded-md transition-colors', FocusRing.Ring],
  variants: {
    tone: {
      [Tone.Success]: 'text-success-soft-foreground hover:bg-success-soft active:bg-success-soft',
      [Tone.Danger]: 'text-destructive-soft-foreground hover:bg-destructive-soft active:bg-destructive-soft',
    },
  },
});
