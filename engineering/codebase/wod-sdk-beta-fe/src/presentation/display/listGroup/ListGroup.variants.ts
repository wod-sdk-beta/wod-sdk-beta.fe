import { Density, tv, type VariantProps } from '../../../foundation/styles';
import type { AssertExact } from '../../../foundation/styles/Tv';

/** Defines the ListGroup item marker style. */
export const ListGroupMarker = {
  /** Refers to no marker, a flush list. */
  None: 'none',
  /** Refers to a filled-disc bullet. */
  Disc: 'disc',
  /** Refers to a decimal-numbered marker. */
  Decimal: 'decimal',
  /** Refers to a check-mark marker. */
  Check: 'check',
} as const;

export type ListGroupMarker = (typeof ListGroupMarker)[keyof typeof ListGroupMarker];

export const listVariants = tv({
  base: 'list-outside',
  variants: {
    marker: {
      none: 'list-none ps-0',
      disc: 'list-disc ps-5',
      decimal: 'list-decimal ps-5',
      check: 'list-none ps-0',
    },
    density: {
      compact: '[&>li]:py-0.5',
      comfortable: '[&>li]:py-1',
      spacious: '[&>li]:py-2',
    },
  },
  defaultVariants: {
    marker: ListGroupMarker.None,
    density: Density.Comfortable,
  },
});

export const listItemVariants = tv({
  base: 'flex items-start gap-3 text-sm text-foreground',
});

/* Compile-time lock: the enum values and the tv marker and density keys are the same sets. */
const _assertListMarker: AssertExact<ListGroupMarker, NonNullable<VariantProps<typeof listVariants>['marker']>> = true;
const _assertListDensity: AssertExact<Density, NonNullable<VariantProps<typeof listVariants>['density']>> = true;
void _assertListMarker;
void _assertListDensity;
