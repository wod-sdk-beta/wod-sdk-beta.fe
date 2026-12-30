import { CoarseHitArea, FocusRing, tv } from '../../../foundation/styles';

/** Styles the composer's frame. */
export const chatComposerVariants = tv({
  base: 'flex w-full items-end gap-2 rounded-2xl border border-input bg-background px-3 py-2 focus-within:ring-2 focus-within:ring-ring',
  variants: {
    isDisabled: { true: 'cursor-not-allowed opacity-60' },
    isReadOnly: { true: 'bg-muted text-muted-foreground focus-within:ring-1 focus-within:ring-muted-foreground' },
  },
});

/** Styles the composer's text area, which draws no box of its own. */
export const chatComposerTextAreaVariants = tv({
  base: 'flex-1 resize-none bg-transparent py-1 text-sm pointer-coarse:text-base leading-relaxed text-foreground placeholder:text-muted-foreground focus:outline-hidden',
  variants: { isReadOnly: { true: 'cursor-default text-muted-foreground' } },
});

/** Styles the send button. */
export const chatComposerSendVariants = tv({
  base: [
    'relative inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full self-end disabled:cursor-not-allowed',
    CoarseHitArea.After,
    FocusRing.Ring,
  ],
  variants: {
    isMuted: {
      true: 'bg-muted text-muted-foreground',
      false: 'bg-primary text-primary-foreground hover:bg-primary/90 active:bg-primary/90',
    },
  },
});
