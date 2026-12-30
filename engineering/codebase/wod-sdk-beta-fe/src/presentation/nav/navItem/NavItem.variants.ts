import { CoarseHitArea, FocusRing, Size, tv, type VariantProps } from '../../../foundation/styles';
import type { AssertExact } from '../../../foundation/styles/Tv';

/** Defines the form a `NavItem` takes. */
export const NavItemVariant = {
  /** Refers to a row of a sidebar or a rail, or to a label in a top bar. */
  Row: 'row',
  /** Refers to a bordered pill as wide as its label, for a strip or a wrap of places. */
  Pill: 'pill',
} as const;

export type NavItemVariant = (typeof NavItemVariant)[keyof typeof NavItemVariant];

/** Provides the item's look per variant and size. */
export const navItemVariants = tv({
  base: [
    'group inline-flex items-center font-medium text-foreground transition-colors',
    'hover:bg-muted active:bg-muted',
    FocusRing.Ring,
    'data-[active]:bg-primary-soft data-[active]:text-primary-soft-foreground',
  ],
  variants: {
    variant: {
      row: 'rounded-md',
      pill: [
        'relative rounded-full border border-border bg-card data-[active]:border-transparent',
        CoarseHitArea.After,
      ],
    },
    /* As wide as the label, against the full row. */
    isInline: {
      true: 'w-auto shrink-0 whitespace-nowrap',
      false: 'w-full',
    },
    size: {
      xs: 'h-7 px-1.5 text-xs gap-1.5',
      sm: 'h-8 px-2 text-sm gap-2',
      md: 'h-9 px-2.5 text-sm gap-2.5',
      lg: 'h-11 px-3 text-base gap-3',
      xl: 'h-12 px-3.5 text-base gap-3.5',
    },
  },
  compoundVariants: [
    /* A round end needs more room beside the label. */
    { variant: 'pill', size: 'xs', class: 'px-2.5' },
    { variant: 'pill', size: 'sm', class: 'px-3 gap-1.5' },
    { variant: 'pill', size: 'md', class: 'px-3.5 gap-2' },
    { variant: 'pill', size: 'lg', class: 'px-4 gap-2' },
    { variant: 'pill', size: 'xl', class: 'px-5 gap-2.5' },
  ],
});

/** Contains the glyph size the `icon` prop draws at each step (px). */
export const NavItemIconSize: Record<Size, number> = { xs: 12, sm: 14, md: 16, lg: 18, xl: 20 };

type NavItemVariants = VariantProps<typeof navItemVariants>;

/* Compile-time lock: enum values are the recipe's keys. */
const _assertNavItemVariant: AssertExact<NavItemVariant, NonNullable<NavItemVariants['variant']>> = true;
const _assertNavItemSize: AssertExact<Size, NonNullable<NavItemVariants['size']>> = true;
void _assertNavItemVariant;
void _assertNavItemSize;
