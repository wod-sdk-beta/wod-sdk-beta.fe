import { tv, Size, SurfaceBlur, SurfaceStyle, type VariantProps } from '../../../foundation/styles';

/** Defines the InertPill color treatment. */
export const InertPillVariant = {
  /** Refers to the neutral grey fill. */
  Neutral: 'neutral',
  /** Refers to the primary brand tint. */
  Brand: 'brand',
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
  /**
   * Refers to the SDK's `SurfaceStyle.Tint` style — a light wash and edge over a dark shade, white text, no blur; a
   * pill laid over imagery. Tuned by `--tint-shade`, `--tint-wash`, `--tint-edge` and `--tint-text`.
   */
  Tint: 'tint',
  /**
   * Refers to the SDK's `SurfaceStyle.Frost` style — a light fill and edge, white text, no shade, no blur; a pill on an
   * already blurred dark panel. Tuned by `--frost-fill`, `--frost-edge` and `--frost-text`.
   */
  Frost: 'frost',
  /**
   * Refers to the SDK's `SurfaceStyle.Success` style — a success-tinted translucent wash, edge and light text, no blur
   * (add `blur`): a positive pill over imagery. Tuned by `--success-fill`, `--success-edge` and `--success-text`.
   */
  GlassSuccess: 'glassSuccess',
  /** Refers to a dashed strong edge with muted text and no fill — a state that has not happened, such as nothing yet. */
  Dashed: 'dashed',
} as const;

export type InertPillVariant = (typeof InertPillVariant)[keyof typeof InertPillVariant];

/** Defines the InertPill silhouette. */
export const InertPillShape = {
  /** Refers to the default text-width pill. */
  Default: 'default',
  /** Refers to an icon-only rounded square of the size step's height. */
  Square: 'square',
  /** Refers to an icon-only circle of the size step's height. */
  Circle: 'circle',
} as const;

export type InertPillShape = (typeof InertPillShape)[keyof typeof InertPillShape];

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

export const inertPillVariants = tv({
  base: 'inline-flex max-w-full items-center rounded-full font-semibold',
  variants: {
    variant: {
      neutral: 'bg-muted text-foreground',
      brand: 'bg-primary-soft text-primary-soft-foreground',
      success: 'bg-success-soft text-success-soft-foreground',
      warning: 'bg-warning-soft text-warning-soft-foreground',
      danger: 'bg-destructive-soft text-destructive-soft-foreground',
      info: 'bg-info-soft text-info-soft-foreground',
      outline: 'border border-border text-foreground',
      surface: 'bg-card text-foreground',
      quiet: 'bg-transparent text-muted-foreground',
      /* Over-media variants take the SDK's styles from `index.css`, border built in; `isOutlined` adds nothing. The
         look is tuned by the `--tint-*` and `--frost-*` custom properties, not by classes: `tint` is the frost wash
         and edge over a shade, so a pill over an image matches the frost pills on a card's dark panel. */
      tint: SurfaceStyle.Tint,
      frost: SurfaceStyle.Frost,
      glassSuccess: SurfaceStyle.Success,
      dashed: 'border border-dashed border-border-strong bg-transparent text-muted-foreground',
    },
    size: {
      sm: 'h-5 gap-1 px-2 text-xs',
      md: 'h-6 gap-1.5 px-2.5 text-xs',
      lg: 'h-7 gap-1.5 px-3 text-sm',
      xl: 'h-8 gap-2 px-3.5 text-sm',
    },
    /* An icon-only pill is as wide as it is tall: the size step's height sets both, the copy's padding and gap drop. */
    shape: {
      default: '',
      square: 'aspect-square shrink-0 justify-center gap-0 rounded-md px-0',
      circle: 'aspect-square shrink-0 justify-center gap-0 px-0',
    },
    /* The backdrop blur is its own axis beside the colour treatment, never inside a style: each member is the SDK's
       `surface-blur-{size}` utility, and an absent `blur` draws none. */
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
    /* The copy wraps onto more lines and the pill grows past its size step's height, which stays its minimum. */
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
    /* The pill may shrink below its copy in a flex row; the label then cuts with an ellipsis. */
    isShrinkable: {
      true: 'min-w-0 shrink whitespace-nowrap',
      false: '',
    },
  },
  compoundVariants: [
    /* The outline takes the tint's own colour, a step stronger than its fill; neutral fills keep the plain border. */
    { isOutlined: true, variant: ['neutral', 'surface', 'quiet', 'outline'], class: 'border-border' },
    { isOutlined: true, variant: 'brand', class: 'border-primary/40' },
    { isOutlined: true, variant: 'success', class: 'border-success/40' },
    { isOutlined: true, variant: 'warning', class: 'border-warning/45' },
    { isOutlined: true, variant: 'danger', class: 'border-destructive/45' },
    { isOutlined: true, variant: 'info', class: 'border-info/40' },
    { isWrapping: true, size: 'sm', class: 'min-h-5' },
    { isWrapping: true, size: 'md', class: 'min-h-6' },
    { isWrapping: true, size: 'lg', class: 'min-h-7' },
    { isWrapping: true, size: 'xl', class: 'min-h-8' },
  ],
  defaultVariants: {
    variant: 'neutral',
    size: 'md',
    shape: 'default',
    isWrapping: false,
    isOutlined: false,
    borderStyle: 'solid',
    isShrinkable: false,
  },
});

/** Pulls the leading icon back by its glyph's side bearing, so its ink gap matches the label's end gap. */
export const inertPillLeadingInset = '-ms-[1.5px]';

/** The leading icon's box per size step; an icon the caller sizes itself keeps its own size. */
export const inertPillLeadingSize = {
  sm: '[&>svg]:size-3',
  md: '[&>svg]:size-3.5',
  lg: '[&>svg]:size-4',
  xl: '[&>svg]:size-4',
} as const;

/** Whether a variant sets its own text colour, so the detail keeps it instead of turning muted — tint, frost too. */
export function isTintedInertPill(variant: InertPillVariant): boolean {
  return (
    variant !== 'neutral' &&
    variant !== 'outline' &&
    variant !== 'surface' &&
    variant !== 'quiet' &&
    variant !== 'dashed'
  );
}

export type InertPillVariants = VariantProps<typeof inertPillVariants>;

/* Compile-time lock: enum values ≡ tv variant value-set (drift = type error). */
type AssertExact<A, B> = [A] extends [B] ? ([B] extends [A] ? true : never) : never;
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
  InertPillShape,
  NonNullable<VariantProps<typeof inertPillVariants>['shape']>
> = true;
/* `size` prop adopts the shared 5-member `Size`; the tv axis styles sm/md/lg/xl, and `xs` falls to `md`. */
const _assertInertPillSize: [NonNullable<VariantProps<typeof inertPillVariants>['size']>] extends [Size]
  ? true
  : never = true;
void _assertInertPillVariant;
void _assertInertPillBorderStyle;
void _assertInertPillBlur;
void _assertInertPillShape;
void _assertInertPillSize;
