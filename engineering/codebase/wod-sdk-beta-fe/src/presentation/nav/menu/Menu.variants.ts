import { tv, type Tone, type VariantProps } from '../../../foundation/styles';
import type { AssertExact } from '../../../foundation/styles/Tv';

/** The layout of a menu surface; its fill, border and shadow come from the surface recipe. */
export const menuVariants = tv({
  base: 'flex min-w-[8rem] flex-col gap-0.5 text-sm outline-hidden [--coarse-hit-gap-y:0.125rem]',
});

/** The row every item kind shares. */
export const menuItemVariants = tv({
  base: 'relative flex w-full cursor-default select-none items-center gap-2 rounded-sm px-2 py-1.5 text-start text-sm outline-hidden transition-colors pointer-coarse:min-h-11 focus:bg-muted focus:text-foreground hover:bg-muted active:bg-muted hover:text-foreground active:text-foreground',
  variants: {
    tone: {
      neutral: 'text-popover-foreground',
      danger:
        'text-destructive-soft-foreground focus:bg-destructive-soft hover:bg-destructive-soft active:bg-destructive-soft',
    },
    isDisabled: {
      true: 'pointer-events-none opacity-50',
    },
    /* The row that opened a submenu stays highlighted while that submenu is open. */
    hasSubmenu: {
      true: 'data-[state=open]:bg-muted',
    },
  },
  defaultVariants: { tone: 'neutral' },
});

/** The heading of a menu or of a group in it. */
export const menuLabelVariants = tv({
  base: 'px-2 py-1.5 text-xs font-semibold text-muted-foreground',
});

/** The rule between menu sections, bled to the edges of an `xs` padded surface; a scrolling menu never squeezes it. */
export const menuSeparatorVariants = tv({
  base: '-mx-1 my-1 h-px shrink-0 bg-border',
});

/** The fixed leading column a checkbox or radio row draws its check mark in. */
export const menuItemIndicatorVariants = tv({
  base: 'inline-flex size-4 shrink-0 items-center justify-center',
});

/** The trailing chevron a submenu trigger row points at its submenu with; it mirrors in right-to-left. */
export const menuSubIndicatorVariants = tv({
  base: 'ms-auto size-4 shrink-0 text-muted-foreground rtl:-scale-x-100',
});

/** Defines the tones a menu row takes. */
export type MenuItemTone = Extract<Tone, typeof Tone.Neutral | typeof Tone.Danger>;

/* Compile-time lock: the row tones are the recipe's `tone` keys. */
const _assertMenuItemTone: AssertExact<MenuItemTone, NonNullable<VariantProps<typeof menuItemVariants>['tone']>> = true;
void _assertMenuItemTone;
