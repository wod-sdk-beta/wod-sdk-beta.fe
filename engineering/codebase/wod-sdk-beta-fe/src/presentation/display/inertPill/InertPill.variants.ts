import { Shape, Size, SurfaceBlur, SurfaceStyle, tv, type VariantProps } from '../../../foundation/styles';
import type { AssertExact } from '../../../foundation/styles/Tv';

/** Defines the InertPill color treatment. */
export const InertPillVariant = {
  /** Refers to the neutral grey fill. */
  Neutral: 'neutral',
  /** Refers to the primary brand tint. */
  Primary: 'primary',
  /** Refers to the positive / confirmation tint. */
  Success: 'success',
  /** Refers to the caution tint. */
  Warning: 'warning',
  /** Refers to the destructive / error tint. */
  Danger: 'danger',
  /** Refers to the informational tint. */
  Info: 'info',
  /** Refers to a bordered, transparent fill. */
  Outline: 'outline',
  /** Refers to the card fill with the body text — a calm status that lets its icon carry the colour. */
  Surface: 'surface',
  /** Refers to a transparent fill with muted text — a state that asks for no attention. */
  Quiet: 'quiet',
  /** Refers to `SurfaceStyle.Tint`, a light wash over a dark shade with white text, for a pill over imagery. */
  Tint: 'tint',
  /** Refers to `SurfaceStyle.Frost`, a light fill and edge with white text, for a pill on a blurred dark panel. */
  Frost: 'frost',
  /** Refers to `SurfaceStyle.Success`, a success-tinted wash with light text, for a positive pill over imagery. */
  GlassSuccess: 'glassSuccess',
  /** Refers to a dashed strong edge with muted text and no fill, for a state that has not happened yet. */
  Dashed: 'dashed',
} as const;

export type InertPillVariant = (typeof InertPillVariant)[keyof typeof InertPillVariant];

/** Defines the InertPill outline's line style; it shows wherever the pill draws a border. */
export const InertPillBorderStyle = {
  /** Refers to a solid outline. */
  Solid: 'solid',
  /** Refers to a dashed outline — a state that has not happened, such as nothing applied. */
  Dashed: 'dashed',
  /** Refers to a dotted outline — a state nobody can tell, such as unknown. */
  Dotted: 'dotted',
} as const;

export type InertPillBorderStyle = (typeof InertPillBorderStyle)[keyof typeof InertPillBorderStyle];

/** Defines the classes of a pill per treatment, size, shape, blur and line style. */
export const inertPillVariants = tv({
  base: 'inline-flex max-w-full items-center rounded-full font-semibold',
  variants: {
    variant: {
      neutral: 'bg-muted text-foreground',
      primary: 'bg-primary-soft text-primary-soft-foreground',
      success: 'bg-success-soft text-success-soft-foreground',
      warning: 'bg-warning-soft text-warning-soft-foreground',
      danger: 'bg-destructive-soft text-destructive-soft-foreground',
      info: 'bg-info-soft text-info-soft-foreground',
      outline: 'border border-border text-foreground',
      surface: 'bg-card text-foreground',
      quiet: 'bg-transparent text-muted-foreground',
      // The over-media variants are the SDK styles of `index.css`, border built in; CSS properties tune them.
      tint: SurfaceStyle.Tint,
      frost: SurfaceStyle.Frost,
      glassSuccess: SurfaceStyle.Success,
      dashed: 'border border-dashed border-border-strong bg-transparent text-muted-foreground',
    },
    size: {
      xs: 'h-4 gap-0.5 px-1.5 text-xs',
      sm: 'h-5 gap-1 px-2 text-xs',
      md: 'h-6 gap-1.5 px-2.5 text-xs',
      lg: 'h-7 gap-1.5 px-3 text-sm',
      xl: 'h-8 gap-2 px-3.5 text-sm',
    },
    // An icon-only pill is as wide as it is tall: the size step's height sets both, the padding and gap drop.
    shape: {
      default: '',
      square: 'aspect-square shrink-0 justify-center gap-0 rounded-md px-0',
      circle: 'aspect-square shrink-0 justify-center gap-0 px-0',
    },
    // The backdrop blur is its own axis: each member is the SDK's `surface-blur-{size}` utility.
    blur: {
      [SurfaceBlur.Default]: SurfaceBlur.Default,
      [SurfaceBlur.Xs]: SurfaceBlur.Xs,
      [SurfaceBlur.Sm]: SurfaceBlur.Sm,
      [SurfaceBlur.Md]: SurfaceBlur.Md,
      [SurfaceBlur.Lg]: SurfaceBlur.Lg,
      [SurfaceBlur.Xl]: SurfaceBlur.Xl,
      [SurfaceBlur.Xxl]: SurfaceBlur.Xxl,
      [SurfaceBlur.Xxxl]: SurfaceBlur.Xxxl,
    },
    // The copy wraps and the pill grows past its size step's height, which stays its minimum.
    isWrapping: {
      true: 'h-auto py-0.5 whitespace-normal',
      false: '',
    },
    isOutlined: {
      true: 'border',
      false: '',
    },
    borderStyle: {
      solid: '',
      dashed: 'border-dashed',
      dotted: 'border-dotted',
    },
    // The pill may shrink below its copy in a flex row; the label then cuts with an ellipsis.
    isShrinkable: {
      true: 'min-w-0 shrink whitespace-nowrap',
      false: '',
    },
  },
  compoundVariants: [
    // The outline takes the tint's colour, a step stronger than its fill; neutral fills keep the plain border.
    {
      isOutlined: true,
      variant: [InertPillVariant.Neutral, InertPillVariant.Surface, InertPillVariant.Quiet, InertPillVariant.Outline],
      class: 'border-border',
    },
    { isOutlined: true, variant: InertPillVariant.Primary, class: 'border-primary/40' },
    { isOutlined: true, variant: InertPillVariant.Success, class: 'border-success/40' },
    { isOutlined: true, variant: InertPillVariant.Warning, class: 'border-warning/45' },
    { isOutlined: true, variant: InertPillVariant.Danger, class: 'border-destructive/45' },
    { isOutlined: true, variant: InertPillVariant.Info, class: 'border-info/40' },
    { isWrapping: true, size: Size.Xs, class: 'min-h-4' },
    { isWrapping: true, size: Size.Sm, class: 'min-h-5' },
    { isWrapping: true, size: Size.Md, class: 'min-h-6' },
    { isWrapping: true, size: Size.Lg, class: 'min-h-7' },
    { isWrapping: true, size: Size.Xl, class: 'min-h-8' },
  ],
  defaultVariants: {
    variant: InertPillVariant.Neutral,
    size: Size.Md,
    shape: Shape.Default,
    isWrapping: false,
    isOutlined: false,
    borderStyle: InertPillBorderStyle.Solid,
    isShrinkable: false,
  },
});

/** Contains the pull that takes the glyph's side bearing off, so its ink gap matches the label's end gap. */
export const InertPillLeadingInset = '-ms-[1.5px]';

/** Contains the leading icon's box per size step; an icon the caller sizes itself keeps its own size. */
export const InertPillLeadingSize: Readonly<Record<Size, string>> = {
  [Size.Xs]: '[&>svg]:size-2.5',
  [Size.Sm]: '[&>svg]:size-3',
  [Size.Md]: '[&>svg]:size-3.5',
  [Size.Lg]: '[&>svg]:size-4',
  [Size.Xl]: '[&>svg]:size-4',
};

/** Contains the pixel size of the `icon` prop's glyph per size step (px). */
export const InertPillIconSize: Readonly<Record<Size, number>> = {
  [Size.Xs]: 10,
  [Size.Sm]: 12,
  [Size.Md]: 14,
  [Size.Lg]: 16,
  [Size.Xl]: 16,
};

/** @internal The variants that keep the muted detail beside their label, having no text color of their own. */
const UntintedVariants: ReadonlySet<InertPillVariant> = new Set([
  InertPillVariant.Neutral,
  InertPillVariant.Outline,
  InertPillVariant.Surface,
  InertPillVariant.Quiet,
  InertPillVariant.Dashed,
]);

/** Returns whether a variant sets its own text color, so the detail keeps it instead of turning muted. */
export function isTintedInertPill(variant: InertPillVariant): boolean {
  return !UntintedVariants.has(variant);
}

// Fails the typecheck when a value set and the recipe's keys drift apart.
const _assertInertPillVariant: AssertExact<
  InertPillVariant,
  NonNullable<VariantProps<typeof inertPillVariants>['variant']>
> = true;
const _assertInertPillBorderStyle: AssertExact<
  InertPillBorderStyle,
  NonNullable<VariantProps<typeof inertPillVariants>['borderStyle']>
> = true;
const _assertInertPillBlur: AssertExact<
  SurfaceBlur,
  NonNullable<VariantProps<typeof inertPillVariants>['blur']>
> = true;
const _assertInertPillShape: AssertExact<
  Extract<Shape, typeof Shape.Default | typeof Shape.Square | typeof Shape.Circle>,
  NonNullable<VariantProps<typeof inertPillVariants>['shape']>
> = true;
const _assertInertPillSize: AssertExact<Size, NonNullable<VariantProps<typeof inertPillVariants>['size']>> = true;
void _assertInertPillVariant;
void _assertInertPillBorderStyle;
void _assertInertPillBlur;
void _assertInertPillShape;
void _assertInertPillSize;
