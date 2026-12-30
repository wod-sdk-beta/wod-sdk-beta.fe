import { Align, GapClass, tv, type VariantProps } from '../../../foundation/styles';
import type { AssertExact } from '../../../foundation/styles/Tv';

/** Defines the cross-axis alignment of `InlineLayout` children: an `Align`, or the text baseline. */
export const InlineLayoutAlign = {
  ...Align,
  /** Refers to baseline alignment of children. */
  Baseline: 'baseline',
} as const;

export type InlineLayoutAlign = (typeof InlineLayoutAlign)[keyof typeof InlineLayoutAlign];

/** Provides the wrapping row of an `InlineLayout`. */
export const inlineLayoutVariants = tv({
  base: 'flex',
  variants: {
    canWrap: { true: 'flex-wrap', false: 'flex-nowrap' },
    gap: GapClass,
    align: {
      start: 'items-start',
      center: 'items-center',
      end: 'items-end',
      baseline: 'items-baseline',
    },
    justify: {
      start: 'justify-start',
      center: 'justify-center',
      end: 'justify-end',
    },
  },
});

/* Compile-time lock: enum values and tv variant keys are the same sets. */
type InlineLayoutVariants = VariantProps<typeof inlineLayoutVariants>;
const _assertInlineAlign: AssertExact<InlineLayoutAlign, NonNullable<InlineLayoutVariants['align']>> = true;
const _assertInlineJustify: AssertExact<Align, NonNullable<InlineLayoutVariants['justify']>> = true;
void _assertInlineAlign;
void _assertInlineJustify;
