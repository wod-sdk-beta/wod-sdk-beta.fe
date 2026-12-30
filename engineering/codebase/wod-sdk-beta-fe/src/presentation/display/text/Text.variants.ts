import { Align, FontWeight, Size, tv, type VariantProps } from '../../../foundation/styles';
import type { AssertExact } from '../../../foundation/styles/Tv';

/** Defines the Text tone, its color role. */
export const TextTone = {
  /** Refers to the default foreground. */
  Default: 'default',
  /** Refers to the muted foreground. */
  Muted: 'muted',
  /** Refers to the subtle foreground. */
  Subtle: 'subtle',
  /** Refers to the primary brand color. */
  Primary: 'primary',
  /** Refers to the positive / confirmation color. */
  Success: 'success',
  /** Refers to the caution color. */
  Warning: 'warning',
  /** Refers to the destructive / error color. */
  Danger: 'danger',
  /** Refers to the informational color. */
  Info: 'info',
} as const;

export type TextTone = (typeof TextTone)[keyof typeof TextTone];

/** Defines the Text alignment. */
export const TextAlign = {
  ...Align,
  /** Refers to justified alignment. */
  Justify: 'justify',
} as const;

export type TextAlign = (typeof TextAlign)[keyof typeof TextAlign];

/** Defines the classes of body text per size, weight, tone, alignment and figures. */
export const textVariants = tv({
  base: '',
  variants: {
    size: {
      xs: 'text-xs',
      sm: 'text-sm',
      md: 'text-base',
      lg: 'text-lg',
      xl: 'text-2xl',
    },
    weight: {
      normal: 'font-normal',
      medium: 'font-medium',
      semibold: 'font-semibold',
      bold: 'font-bold',
    },
    tone: {
      default: 'text-foreground',
      muted: 'text-muted-foreground',
      subtle: 'text-subtle-foreground',
      primary: 'text-primary-soft-foreground',
      success: 'text-success-soft-foreground',
      warning: 'text-warning-soft-foreground',
      danger: 'text-destructive-soft-foreground',
      info: 'text-info-soft-foreground',
    },
    align: {
      start: 'text-start',
      center: 'text-center',
      end: 'text-end',
      justify: 'text-justify',
    },
    isTruncated: {
      true: 'truncate',
    },
    isTabular: {
      true: 'tabular-nums',
    },
  },
  defaultVariants: {
    size: Size.Md,
    weight: FontWeight.Normal,
    tone: TextTone.Default,
  },
});

// Fails the typecheck when a value set and the recipe's keys drift apart.
const _assertTextSize: AssertExact<Size, NonNullable<VariantProps<typeof textVariants>['size']>> = true;
const _assertTextWeight: AssertExact<FontWeight, NonNullable<VariantProps<typeof textVariants>['weight']>> = true;
const _assertTextTone: AssertExact<TextTone, NonNullable<VariantProps<typeof textVariants>['tone']>> = true;
const _assertTextAlign: AssertExact<TextAlign, NonNullable<VariantProps<typeof textVariants>['align']>> = true;
void _assertTextSize;
void _assertTextWeight;
void _assertTextTone;
void _assertTextAlign;
