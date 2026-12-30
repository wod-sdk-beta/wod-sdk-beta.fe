import { tv, Size, Tone, type Shape, type VariantProps } from '../../../foundation/styles';
import type { AssertExact } from '../../../foundation/styles/Tv';

/** Defines the Avatar tone palette (`none` cedes color to autoColor). */
export const AvatarTone = {
  /** Refers to no tone — autoColor takes over the cascade. */
  None: 'none',
  /** Refers to the neutral / default palette. */
  Neutral: Tone.Neutral,
  /** Refers to the primary brand palette. */
  Primary: Tone.Primary,
  /** Refers to the destructive / error palette. */
  Danger: Tone.Danger,
  /** Refers to the positive / confirmation palette. */
  Success: Tone.Success,
  /** Refers to the caution palette. */
  Warning: Tone.Warning,
} as const;

export type AvatarTone = (typeof AvatarTone)[keyof typeof AvatarTone];

/** Defines the Avatar background fill style. */
export const AvatarBackground = {
  /** Refers to a flat, solid fill. */
  Solid: 'solid',
  /** Refers to a tone-gradient fill. */
  Gradient: 'gradient',
} as const;

export type AvatarBackground = (typeof AvatarBackground)[keyof typeof AvatarBackground];

/** Defines the Avatar size steps: `Size` and one larger; each sets the box and the type size together. */
export const AvatarSize = {
  ...Size,
  /** Refers to the 2x extra-large step (80px). */
  Xxl: '2xl',
} as const;

export type AvatarSize = (typeof AvatarSize)[keyof typeof AvatarSize];

/** Contains the hue of each auto colour in OKLCH degrees, from red round to rose. */
export const AvatarHues: ReadonlyArray<number> = [
  25, 47, 70, 90, 128, 149, 163, 182, 213, 237, 260, 277, 293, 305, 322, 354, 12,
];

/** Contains the auto colour's classes over `--avatar-hue`; `AvatarContrast.test.ts` holds every hue to 4.5:1. */
export const AvatarAutoColorClass =
  'bg-[oklch(0.94_0.05_var(--avatar-hue))] text-[oklch(0.42_0.12_var(--avatar-hue))] ' +
  'dark:bg-[oklch(0.38_0.09_var(--avatar-hue))] dark:text-[oklch(0.95_0.04_var(--avatar-hue))]';

export const avatarVariants = tv({
  base: 'inline-flex shrink-0 select-none items-center justify-center overflow-hidden font-medium',
  variants: {
    size: {
      xs: 'h-6 w-6 text-xs',
      sm: 'h-8 w-8 text-sm',
      md: 'h-10 w-10 text-base',
      lg: 'h-12 w-12 text-lg',
      xl: 'h-16 w-16 text-xl',
      '2xl': 'h-20 w-20 text-2xl',
    },
    shape: {
      circle: 'rounded-full',
      square: 'rounded-md',
    },
    tone: {
      // 'none' is used when autoColor takes over — prevents theme tokens from competing in the cascade.
      none: '',
      neutral: 'bg-muted text-muted-foreground',
      primary: 'bg-primary-soft text-primary-soft-foreground',
      danger: 'bg-destructive-soft text-destructive-soft-foreground',
      success: 'bg-success-soft text-success-soft-foreground',
      warning: 'bg-warning-soft text-warning-soft-foreground',
    },
    background: {
      solid: '',
      // Gradient class composed in compoundVariants × tone.
      gradient: '',
    },
    ringTone: {
      none: '',
      neutral: 'ring-2 ring-offset-2 ring-border ring-offset-background',
      primary: 'ring-2 ring-offset-2 ring-primary ring-offset-background',
      danger: 'ring-2 ring-offset-2 ring-destructive ring-offset-background',
      success: 'ring-2 ring-offset-2 ring-success ring-offset-background',
      warning: 'ring-2 ring-offset-2 ring-warning ring-offset-background',
    },
    isLoading: {
      /* The tile keeps its size and shape; forced colours keep it visible as a `GrayText` outline. */
      true:
        'bg-muted! bg-none! text-transparent [&_*]:invisible motion-safe:animate-pulse ' +
        'forced-colors:[forced-color-adjust:none] forced-colors:bg-[color:Canvas]! forced-colors:outline-1 ' +
        'forced-colors:outline-solid forced-colors:-outline-offset-1 forced-colors:outline-[color:GrayText]',
      false: '',
    },
  },
  compoundVariants: [
    // gradient × tone
    { background: 'gradient', tone: 'neutral', class: 'bg-gradient-to-br from-muted to-muted/40' },
    {
      background: 'gradient',
      tone: 'primary',
      class: 'bg-gradient-to-br from-primary-soft to-primary text-primary-foreground',
    },
    {
      background: 'gradient',
      tone: 'danger',
      class: 'bg-gradient-to-br from-destructive-soft to-destructive text-destructive-foreground',
    },
    {
      background: 'gradient',
      tone: 'success',
      class: 'bg-gradient-to-br from-success-soft to-success text-success-foreground',
    },
    {
      background: 'gradient',
      tone: 'warning',
      class: 'bg-gradient-to-br from-warning-soft to-warning text-warning-foreground',
    },
  ],
  defaultVariants: {
    size: 'md',
    shape: 'circle',
    tone: 'neutral',
    background: 'solid',
    ringTone: 'none',
    isLoading: false,
  },
});

export type AvatarVariants = VariantProps<typeof avatarVariants>;

/* Compile-time lock: enum values ≡ tv size/shape/tone/background/ringTone value-sets (drift = type error). */
const _assertAvatarSize: AssertExact<AvatarSize, NonNullable<VariantProps<typeof avatarVariants>['size']>> = true;
const _assertAvatarShape: AssertExact<
  Extract<Shape, typeof Shape.Circle | typeof Shape.Square>,
  NonNullable<VariantProps<typeof avatarVariants>['shape']>
> = true;
const _assertAvatarTone: AssertExact<AvatarTone, NonNullable<VariantProps<typeof avatarVariants>['tone']>> = true;
const _assertAvatarBackground: AssertExact<
  AvatarBackground,
  NonNullable<VariantProps<typeof avatarVariants>['background']>
> = true;
const _assertAvatarRing: AssertExact<AvatarTone, NonNullable<VariantProps<typeof avatarVariants>['ringTone']>> = true;
void _assertAvatarSize;
void _assertAvatarShape;
void _assertAvatarTone;
void _assertAvatarBackground;
void _assertAvatarRing;
