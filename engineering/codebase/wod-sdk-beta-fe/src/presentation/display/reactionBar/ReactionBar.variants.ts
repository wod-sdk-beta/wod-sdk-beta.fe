import { FocusRing, tv } from '../../../foundation/styles';

export const reactionPillVariants = tv({
  base: [
    'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs leading-none transition-colors',
    FocusRing.Ring,
  ],
  variants: {
    isReacted: {
      true: 'border-primary bg-primary-soft text-primary-soft-foreground',
      false: 'border-border bg-background hover:bg-muted active:bg-muted',
    },
  },
});

/** Contains the classes of the trailing add-reaction button. */
export const ReactionAddClasses = [
  'inline-flex items-center justify-center rounded-full border border-dashed border-border px-2 py-0.5',
  'text-muted-foreground transition-colors hover:bg-muted active:bg-muted hover:text-foreground',
  'active:text-foreground',
  FocusRing.Ring,
];
