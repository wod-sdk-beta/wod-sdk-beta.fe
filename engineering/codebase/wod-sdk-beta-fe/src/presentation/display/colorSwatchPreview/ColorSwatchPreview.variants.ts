import { FocusRing, Shape, Size, tv, type VariantProps } from '../../../foundation/styles';
import type { AssertExact } from '../../../foundation/styles/Tv';

/** Defines the classes of a swatch per size, shape and state, over a checkerboard backdrop. */
export const colorSwatchVariants = tv({
  base: [
    // Forced colors would drop the shadow that paints the color, so the swatch keeps its own.
    'inline-block shrink-0 border border-border forced-color-adjust-none',
    // One class token, so Tailwind reads it from the source: the checkerboard behind a partial-alpha color.
    'bg-[image:linear-gradient(45deg,_#ddd_25%,_transparent_25%),_linear-gradient(-45deg,_#ddd_25%,_transparent_25%),_linear-gradient(45deg,_transparent_75%,_#ddd_75%),_linear-gradient(-45deg,_transparent_75%,_#ddd_75%)]',
    'bg-[length:8px_8px] bg-[position:0_0,_0_4px,_4px_-4px,_-4px_0px]',
  ],
  variants: {
    size: {
      xs: 'h-4 w-4',
      sm: 'h-5 w-5',
      md: 'h-6 w-6',
      lg: 'h-9 w-9',
    },
    shape: {
      square: 'rounded-sm',
      circle: 'rounded-full',
    },
    isInteractive: {
      true: [
        'cursor-pointer transition-shadow focus-visible:ring-offset-1 hover:shadow-sm active:shadow-sm',
        FocusRing.Ring,
      ],
      false: '',
    },
    isSelected: {
      true: 'ring-2 ring-ring ring-offset-1',
      false: '',
    },
    isDisabled: {
      true: 'cursor-not-allowed opacity-50',
      false: '',
    },
  },
  defaultVariants: {
    size: Size.Md,
    shape: Shape.Square,
    isInteractive: false,
    isSelected: false,
    isDisabled: false,
  },
});

// Fails the typecheck when a value set and the recipe's keys drift apart.
const _assertColorSwatchSize: AssertExact<
  Exclude<Size, typeof Size.Xl>,
  NonNullable<VariantProps<typeof colorSwatchVariants>['size']>
> = true;
const _assertColorSwatchShape: AssertExact<
  Extract<Shape, typeof Shape.Square | typeof Shape.Circle>,
  NonNullable<VariantProps<typeof colorSwatchVariants>['shape']>
> = true;
void _assertColorSwatchSize;
void _assertColorSwatchShape;
