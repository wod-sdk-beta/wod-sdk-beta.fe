import { HtmlElement } from '../../../foundation/dom';
import { FontWeight, Size, tv, type Align, type VariantProps } from '../../../foundation/styles';
import type { AssertExact } from '../../../foundation/styles/Tv';

/** Defines a heading's outline level, `h1` to `h6`. */
export type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

/** Contains the element of each outline level. */
export const HeadingTag: Readonly<Record<HeadingLevel, HtmlElement>> = {
  1: HtmlElement.H1,
  2: HtmlElement.H2,
  3: HtmlElement.H3,
  4: HtmlElement.H4,
  5: HtmlElement.H5,
  6: HtmlElement.H6,
};

/** Defines the Heading visual size step, apart from its semantic level: `Size` and three larger. */
export const HeadingSize = {
  ...Size,
  /** Refers to the 2x-large step. */
  Xxl: '2xl',
  /** Refers to the 3x-large step. */
  Xxxl: '3xl',
  /** Refers to the 4x-large step. */
  Xxxxl: '4xl',
} as const;

export type HeadingSize = (typeof HeadingSize)[keyof typeof HeadingSize];

/** Defines the classes of a heading per size, weight and alignment. */
export const headingVariants = tv({
  base: 'font-semibold tracking-tight text-foreground',
  variants: {
    size: {
      xs: 'text-sm',
      sm: 'text-base',
      md: 'text-lg',
      lg: 'text-lg',
      xl: 'text-2xl',
      '2xl': 'text-3xl',
      '3xl': 'text-3xl',
      '4xl': 'text-5xl',
    },
    weight: {
      normal: 'font-normal',
      medium: 'font-medium',
      semibold: 'font-semibold',
      bold: 'font-bold',
    },
    align: {
      start: 'text-start',
      center: 'text-center',
      end: 'text-end',
    },
  },
  defaultVariants: {
    size: HeadingSize.Lg,
    weight: FontWeight.Semibold,
  },
});

// Fails the typecheck when a value set and the recipe's keys drift apart.
const _assertHeadingSize: AssertExact<HeadingSize, NonNullable<VariantProps<typeof headingVariants>['size']>> = true;
const _assertHeadingWeight: AssertExact<FontWeight, NonNullable<VariantProps<typeof headingVariants>['weight']>> = true;
const _assertHeadingAlign: AssertExact<Align, NonNullable<VariantProps<typeof headingVariants>['align']>> = true;
void _assertHeadingSize;
void _assertHeadingWeight;
void _assertHeadingAlign;
