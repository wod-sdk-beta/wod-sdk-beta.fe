import { FocusRing, tv } from '../../../foundation/styles';

/** The strip's own entry look, shared by a trigger and a plain link. */
export const navigationMenuEntryVariants = tv({
  base: [
    'inline-flex items-center rounded-md px-3 py-1.5 text-sm font-medium text-foreground transition-colors',
    'hover:bg-muted active:bg-muted',
    FocusRing.Ring,
  ],
  variants: {
    kind: {
      trigger: 'gap-1 data-[state=open]:bg-muted',
      link: 'hover:underline-offset-2 active:underline-offset-2',
    },
  },
});

/** The chevron of a trigger, turned while its panel is open. */
export const navigationMenuIndicatorVariants = tv({
  base: 'transition-transform',
  variants: { isOpen: { true: 'rotate-180' } },
});
