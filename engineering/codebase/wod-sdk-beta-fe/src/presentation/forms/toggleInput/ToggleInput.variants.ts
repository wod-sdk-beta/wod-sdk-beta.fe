import { tv, type ColorTone, SurfaceBlur, type VariantProps } from '../../../foundation/styles';
import type { AssertExact } from '../../../foundation/styles/Tv';
import type { ChoiceVariant } from '../ChoiceVariant';

/** Defines the element ToggleInput renders as. */
export const ToggleInputElement = {
  /** Refers to a native `<button>`. */
  Button: 'button',
  /** Refers to a `<div>` with `role="button"` — interactive children nest without button-in-button. */
  Div: 'div',
} as const;

export type ToggleInputElement = (typeof ToggleInputElement)[keyof typeof ToggleInputElement];

/* Variant × tone matrix for the press-state appearance, over Button's ghost / neutral baseline. */
export const toggleButtonVariants = tv({
  base: '',
  variants: {
    variant: {
      ghost: '',
      soft: '',
      outline: 'border',
      solid: 'border',
      glass: `border border-transparent ${SurfaceBlur.Md}`,
      glassSurface: `border ${SurfaceBlur.Md}`,
    },
    tone: {
      primary: '',
      neutral: '',
      danger: '',
      success: '',
      warning: '',
    },
  },
  compoundVariants: [
    /* Over a transparent fill the pressed text is `-soft-foreground`: the full tone reads at only 1.85:1 there. */
    // === GHOST × tone — text color only, transparent bg ===
    { variant: 'ghost', tone: 'primary', class: 'text-foreground/50 data-[pressed=true]:text-primary-soft-foreground' },
    { variant: 'ghost', tone: 'neutral', class: 'text-foreground/50 data-[pressed=true]:text-foreground' },
    {
      variant: 'ghost',
      tone: 'danger',
      class: 'text-foreground/50 data-[pressed=true]:text-destructive-soft-foreground',
    },
    { variant: 'ghost', tone: 'success', class: 'text-foreground/50 data-[pressed=true]:text-success-soft-foreground' },
    { variant: 'ghost', tone: 'warning', class: 'text-foreground/50 data-[pressed=true]:text-warning-soft-foreground' },

    // === SOFT × tone — pressed gets tone-soft bg ===
    {
      variant: 'soft',
      tone: 'primary',
      class: 'text-foreground/70 data-[pressed=true]:bg-primary-soft data-[pressed=true]:text-primary-soft-foreground',
    },
    {
      variant: 'soft',
      tone: 'neutral',
      class: 'text-foreground/70 data-[pressed=true]:bg-muted data-[pressed=true]:text-foreground',
    },
    {
      variant: 'soft',
      tone: 'danger',
      class:
        'text-foreground/70 data-[pressed=true]:bg-destructive-soft data-[pressed=true]:text-destructive-soft-foreground',
    },
    {
      variant: 'soft',
      tone: 'success',
      class: 'text-foreground/70 data-[pressed=true]:bg-success-soft data-[pressed=true]:text-success-soft-foreground',
    },
    {
      variant: 'soft',
      tone: 'warning',
      class: 'text-foreground/70 data-[pressed=true]:bg-warning-soft data-[pressed=true]:text-warning-soft-foreground',
    },

    // === OUTLINE × tone — pressed swaps to tone border + tone text ===
    {
      variant: 'outline',
      tone: 'primary',
      class:
        'border-input text-foreground/70 data-[pressed=true]:border-primary data-[pressed=true]:text-primary-soft-foreground',
    },
    {
      variant: 'outline',
      tone: 'neutral',
      class:
        'border-input text-foreground/70 data-[pressed=true]:border-foreground data-[pressed=true]:text-foreground',
    },
    {
      variant: 'outline',
      tone: 'danger',
      class:
        'border-input text-foreground/70 data-[pressed=true]:border-destructive data-[pressed=true]:text-destructive-soft-foreground',
    },
    {
      variant: 'outline',
      tone: 'success',
      class:
        'border-input text-foreground/70 data-[pressed=true]:border-success data-[pressed=true]:text-success-soft-foreground',
    },
    {
      variant: 'outline',
      tone: 'warning',
      class:
        'border-input text-foreground/70 data-[pressed=true]:border-warning data-[pressed=true]:text-warning-soft-foreground',
    },

    // === SOLID × tone — pressed fills with tone ===
    {
      variant: 'solid',
      tone: 'primary',
      class:
        'border-input bg-background text-foreground/70 data-[pressed=true]:bg-primary data-[pressed=true]:border-primary data-[pressed=true]:text-primary-foreground',
    },
    {
      variant: 'solid',
      tone: 'neutral',
      class:
        'border-input bg-background text-foreground/70 data-[pressed=true]:bg-foreground data-[pressed=true]:border-foreground data-[pressed=true]:text-background',
    },
    {
      variant: 'solid',
      tone: 'danger',
      class:
        'border-input bg-background text-foreground/70 data-[pressed=true]:bg-destructive data-[pressed=true]:border-destructive data-[pressed=true]:text-destructive-foreground',
    },
    {
      variant: 'solid',
      tone: 'success',
      class:
        'border-input bg-background text-foreground/70 data-[pressed=true]:bg-success data-[pressed=true]:border-success data-[pressed=true]:text-success-foreground',
    },
    {
      variant: 'solid',
      tone: 'warning',
      class:
        'border-input bg-background text-foreground/70 data-[pressed=true]:bg-warning data-[pressed=true]:border-warning data-[pressed=true]:text-warning-foreground',
    },

    // === GLASS × tone — dark glass; pressed darkens slightly + tone-tinted text on tone variants ===
    {
      variant: 'glass',
      tone: 'primary',
      class: 'bg-shade-45 text-frost-60 data-[pressed=true]:bg-shade-65 data-[pressed=true]:text-white',
    },
    {
      variant: 'glass',
      tone: 'neutral',
      class: 'bg-shade-45 text-frost-60 data-[pressed=true]:bg-shade-65 data-[pressed=true]:text-white',
    },
    {
      variant: 'glass',
      tone: 'danger',
      class: 'bg-shade-45 text-frost-60 data-[pressed=true]:bg-shade-65 data-[pressed=true]:text-destructive',
    },
    {
      variant: 'glass',
      tone: 'success',
      class: 'bg-shade-45 text-frost-60 data-[pressed=true]:bg-shade-65 data-[pressed=true]:text-success',
    },
    {
      variant: 'glass',
      tone: 'warning',
      class: 'bg-shade-45 text-frost-60 data-[pressed=true]:bg-shade-65 data-[pressed=true]:text-warning',
    },

    // === GLASS-SURFACE × tone — same as glass + visible border emphasis on press ===
    {
      variant: 'glassSurface',
      tone: 'primary',
      class:
        'bg-shade-45 text-frost-60 border-frost-10 data-[pressed=true]:bg-shade-65 data-[pressed=true]:text-white data-[pressed=true]:border-frost-40',
    },
    {
      variant: 'glassSurface',
      tone: 'neutral',
      class:
        'bg-shade-45 text-frost-60 border-frost-10 data-[pressed=true]:bg-shade-65 data-[pressed=true]:text-white data-[pressed=true]:border-frost-40',
    },
    {
      variant: 'glassSurface',
      tone: 'danger',
      class:
        'bg-shade-45 text-frost-60 border-frost-10 data-[pressed=true]:bg-shade-65 data-[pressed=true]:text-destructive data-[pressed=true]:border-destructive/60',
    },
    {
      variant: 'glassSurface',
      tone: 'success',
      class:
        'bg-shade-45 text-frost-60 border-frost-10 data-[pressed=true]:bg-shade-65 data-[pressed=true]:text-success data-[pressed=true]:border-success/60',
    },
    {
      variant: 'glassSurface',
      tone: 'warning',
      class:
        'bg-shade-45 text-frost-60 border-frost-10 data-[pressed=true]:bg-shade-65 data-[pressed=true]:text-warning data-[pressed=true]:border-warning/60',
    },
  ],
  defaultVariants: {
    variant: 'ghost',
    tone: 'primary',
  },
});

export type ToggleInputVariants = VariantProps<typeof toggleButtonVariants>;

/* Compile-time lock: enum values ≡ tv axis keys (drift = type error). */
const _assertToggleButtonVariant: AssertExact<ChoiceVariant, NonNullable<ToggleInputVariants['variant']>> = true;
const _assertToggleButtonTone: AssertExact<ColorTone, NonNullable<ToggleInputVariants['tone']>> = true;
void _assertToggleButtonVariant;
void _assertToggleButtonTone;
