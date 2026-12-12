import { tv, Tones, ColorTone, CoarseHitArea, SurfaceBlur, type VariantProps } from '../../../foundation/styles';

/** Defines the Button visual surface style. */
export const ButtonVariant = {
  /** Refers to an opaque, filled surface. */
  Solid: 'solid',
  /** Refers to a muted/tinted fill. */
  Soft: 'soft',
  /** Refers to a subtle tinted fill + tone-colored border. */
  Surface: 'surface',
  /** Refers to a transparent fill + tone border. */
  Outline: 'outline',
  /** Refers to a borderless, transparent-at-rest button. */
  Ghost: 'ghost',
  /** Refers to a borderless button that reveals a bordered pill on hover/focus. */
  Reveal: 'reveal',
  /** Refers to an inline text link. */
  Link: 'link',
  /** Refers to a translucent glass wash + blur. */
  Glass: 'glass',
  /** Refers to a glass surface with a hairline border. */
  GlassSurface: 'glass-surface',
} as const;

export type ButtonVariant = (typeof ButtonVariant)[keyof typeof ButtonVariant];

/** Defines the Button silhouette. */
export const ButtonShape = {
  /** Refers to the default (text-width) shape. */
  Default: 'default',
  /** Refers to a square (1:1) icon shape. */
  Square: 'square',
  /** Refers to a circular icon shape. */
  Circle: 'circle',
  /** Refers to the text-width shape with fully rounded ends — a pill-shaped action. */
  Pill: 'pill',
} as const;

export type ButtonShape = (typeof ButtonShape)[keyof typeof ButtonShape];

/** Defines the Button size steps; each sets the height, padding, type size, corners and gap together. */
export const ButtonSize = {
  /** Refers to the extra-small step (24px), the hit-area floor. */
  Xs: 'xs',
  /** Refers to the small step. */
  Sm: 'sm',
  /** Refers to the medium step. */
  Md: 'md',
  /** Refers to the large step. */
  Lg: 'lg',
  /** Refers to the extra-large step. */
  Xl: 'xl',
} as const;

export type ButtonSize = (typeof ButtonSize)[keyof typeof ButtonSize];

/** Button visual surface — see Button.standard.md + Button.spec.md. */
export const buttonVariants = tv({
  base: [
    // layout
    'group inline-flex items-center justify-center gap-2',
    // typography
    'font-medium align-middle',
    // borders (forced-colors fallback)
    'border border-transparent',
    'forced-colors:border-[ButtonBorder]',
    // transitions (color only)
    'transition-colors duration-150 ease-out',
    'motion-reduce:transition-none',
    // focus
    'outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
    // disabled (native attr handles click-blocking; pointer-events-none would
    // suppress the cursor visual, so we don't add it here)
    'disabled:opacity-50 disabled:cursor-not-allowed',
    // loading — dimmed and busy, but still focusable (clicks are swallowed in the handler)
    'data-[state=loading]:opacity-70 data-[state=loading]:cursor-progress',
    // skeleton state — wins over everything; the box keeps its size and radius, motion only when allowed
    'data-[state=skeleton]:bg-muted! data-[state=skeleton]:bg-none! data-[state=skeleton]:shadow-none! data-[state=skeleton]:text-transparent! data-[state=skeleton]:border-transparent! data-[state=skeleton]:cursor-default! data-[state=skeleton]:!pointer-events-none data-[state=skeleton]:motion-safe:animate-pulse',
    'data-[state=skeleton]:[&>*]:!invisible',
    // forced colours repaint the fill and show the label — the placeholder keeps a `GrayText` outline instead
    'data-[state=skeleton]:forced-colors:[forced-color-adjust:none] data-[state=skeleton]:forced-colors:bg-[color:Canvas]! data-[state=skeleton]:forced-colors:outline-1 data-[state=skeleton]:forced-colors:outline-solid data-[state=skeleton]:forced-colors:-outline-offset-1 data-[state=skeleton]:forced-colors:outline-[color:GrayText]',
  ],
  variants: {
    variant: {
      solid: '',
      soft: '',
      surface: '',
      outline: 'bg-transparent',
      ghost: 'bg-transparent',
      // Borderless + transparent at rest; on hover / focus-visible a bordered pill is
      // revealed (border + bg + foreground text). Per-tone reveal target set via
      // compoundVariants below. Pairs with `hoverSlot` for the icon-swap affordance.
      reveal: 'bg-transparent border-transparent',
      // An inline text link keeps its text height and takes no hit area under a coarse pointer (the touch compounds
      // below skip it): it sits in a line of prose, which WCAG 2.5.8 exempts from the target size.
      link: 'bg-transparent h-auto! p-0! rounded-none! underline-offset-4 hover:underline active:underline focus-visible:ring-offset-0',
      // Base = neutral/default tone: dark image-overlay wash + blur. Non-neutral tones resolve
      // through the shared `Tones.glass` palette via compoundVariants below (so tone + color
      // overrides apply). `SurfaceBlur.Md` stays here for every tone.
      glass: SurfaceBlur.Md,
      'glass-surface': `${SurfaceBlur.Md} border-frost-10`,
    },
    tone: {
      primary: '',
      neutral: '',
      danger: '',
      success: '',
      warning: '',
    },
    size: {
      // min-h/min-w floor keeps the hit-target ≥ 24×24 (WCAG 2.2 SC 2.5.8) even when
      // --ui-density-scale < 1 would otherwise shrink it below the floor. Applies to
      // square/circle xs too (the min-h sets the box height; min-w the width).
      // Every size reaches 44×44 under a coarse pointer (a finger) through the hit area in compoundVariants below,
      // leaving the fine-pointer box as is; lg and xl are already taller, so theirs matches the box.
      xs: 'h-[calc(1.5rem*var(--ui-density-scale,1))] min-h-6 min-w-6 px-[calc(0.5rem*var(--ui-density-scale,1))] text-xs rounded-sm gap-1',
      sm: 'h-[calc(2rem*var(--ui-density-scale,1))] px-[calc(0.75rem*var(--ui-density-scale,1))] text-sm rounded-md gap-1.5',
      md: 'h-[calc(2.5rem*var(--ui-density-scale,1))] px-[calc(1rem*var(--ui-density-scale,1))] text-sm rounded-md gap-2',
      lg: 'h-[calc(3rem*var(--ui-density-scale,1))] px-[calc(1.5rem*var(--ui-density-scale,1))] text-base rounded-lg gap-2',
      xl: 'h-[calc(3.5rem*var(--ui-density-scale,1))] px-[calc(2rem*var(--ui-density-scale,1))] text-base rounded-lg gap-2.5',
    },
    shape: {
      default: '',
      square: 'aspect-square px-0!',
      circle: 'aspect-square px-0! rounded-full!',
      pill: 'rounded-full!',
    },
    fullWidth: {
      true: 'w-full',
      false: '',
    },
    wrap: {
      true: 'whitespace-normal text-left',
      // The root never clips, under either pointer, so the hit area below reaches past it; a single-line label
      // clips inside its own span (Button.vue) instead.
      false: 'whitespace-nowrap',
    },
    // Unavailable: still a tab stop, but dashed and dimmed. `relative` anchors the slash below and yields to a
    // consumer's own position class through `cn`.
    unavailable: {
      true: 'relative border-dashed opacity-60 cursor-not-allowed',
      false: '',
    },
  },
  compoundVariants: [
    // === SOLID × tone ===
    {
      variant: 'solid',
      tone: 'primary',
      class: 'bg-primary text-primary-foreground hover:bg-primary/90 active:bg-primary/95',
    },
    { variant: 'solid', tone: 'neutral', class: 'bg-muted text-foreground hover:bg-muted/80 active:bg-muted/85' },
    {
      variant: 'solid',
      tone: 'danger',
      class: 'bg-destructive text-destructive-foreground hover:bg-destructive/90 active:bg-destructive/95',
    },
    {
      variant: 'solid',
      tone: 'success',
      class: 'bg-success text-success-foreground hover:bg-success/90 active:bg-success/95',
    },
    {
      variant: 'solid',
      tone: 'warning',
      class: 'bg-warning text-warning-foreground hover:bg-warning/90 active:bg-warning/95',
    },

    // === SOFT × tone ===
    {
      variant: 'soft',
      tone: 'primary',
      class: 'bg-primary-soft text-primary-soft-foreground hover:bg-primary-soft/80 active:bg-primary-soft/85',
    },
    { variant: 'soft', tone: 'neutral', class: 'bg-muted/60 text-foreground hover:bg-muted/80 active:bg-muted/85' },
    {
      variant: 'soft',
      tone: 'danger',
      class:
        'bg-destructive-soft text-destructive-soft-foreground hover:bg-destructive-soft/80 active:bg-destructive-soft/85',
    },
    {
      variant: 'soft',
      tone: 'success',
      class: 'bg-success-soft text-success-soft-foreground hover:bg-success-soft/80 active:bg-success-soft/85',
    },
    {
      variant: 'soft',
      tone: 'warning',
      class: 'bg-warning-soft text-warning-soft-foreground hover:bg-warning-soft/80 active:bg-warning-soft/85',
    },

    /*
     * `text-{tone}-soft-foreground`, not `text-{tone}`, everywhere the fill is transparent or
     * a light tint (surface · outline · ghost · reveal · link below).
     *
     * `text-{tone}` is the SOLID-fill accent: it is picked to carry the tone at full strength
     * against its own opaque background, and on a light surface it is simply too light —
     * `outline/warning` measured 1.85:1 and `surface/warning` 1.72:1 on this file's own
     * `theme-smart-qr` card. `--color-{tone}-soft-foreground` is the token minted for exactly
     * this pairing, and the `soft` rows below have always used it; these rows were the ones
     * that were missed. Borders stay full-strength `{tone}` so the tone still reads.
     * Matches `foundation/styles/constants/Tones.ts`, which routes `soft` + `outline` the same way.
     */
    // === SURFACE × tone (subtle tinted bg + visible tone-colored border) ===
    {
      variant: 'surface',
      tone: 'primary',
      class: 'bg-primary/5 border-primary/40 text-primary-soft-foreground hover:bg-primary/10 active:bg-primary/15',
    },
    {
      variant: 'surface',
      tone: 'neutral',
      class: 'bg-muted/30 border-border-strong text-foreground hover:bg-muted/50 active:bg-muted/70',
    },
    {
      variant: 'surface',
      tone: 'danger',
      class:
        'bg-destructive/5 border-destructive/40 text-destructive-soft-foreground hover:bg-destructive/10 active:bg-destructive/15',
    },
    {
      variant: 'surface',
      tone: 'success',
      class: 'bg-success/5 border-success/40 text-success-soft-foreground hover:bg-success/10 active:bg-success/15',
    },
    {
      variant: 'surface',
      tone: 'warning',
      class: 'bg-warning/10 border-warning/40 text-warning-soft-foreground hover:bg-warning/15 active:bg-warning/20',
    },

    // === OUTLINE × tone ===
    {
      variant: 'outline',
      tone: 'primary',
      class: 'border-primary/50 text-primary-soft-foreground hover:bg-primary/10 active:bg-primary/15',
    },
    {
      variant: 'outline',
      tone: 'neutral',
      class: 'border-border-strong text-foreground hover:bg-muted/50 active:bg-muted/70',
    },
    {
      variant: 'outline',
      tone: 'danger',
      class: 'border-destructive/50 text-destructive-soft-foreground hover:bg-destructive/10 active:bg-destructive/15',
    },
    {
      variant: 'outline',
      tone: 'success',
      class: 'border-success/50 text-success-soft-foreground hover:bg-success/10 active:bg-success/15',
    },
    {
      variant: 'outline',
      tone: 'warning',
      class: 'border-warning/60 text-warning-soft-foreground hover:bg-warning/10 active:bg-warning/15',
    },

    // === GHOST × tone ===
    {
      variant: 'ghost',
      tone: 'primary',
      class: 'text-primary-soft-foreground hover:bg-primary/10 active:bg-primary/15',
    },
    { variant: 'ghost', tone: 'neutral', class: 'text-foreground hover:bg-foreground/10 active:bg-foreground/15' },
    {
      variant: 'ghost',
      tone: 'danger',
      class: 'text-destructive-soft-foreground hover:bg-destructive/10 active:bg-destructive/15',
    },
    {
      variant: 'ghost',
      tone: 'success',
      class: 'text-success-soft-foreground hover:bg-success/10 active:bg-success/15',
    },
    {
      variant: 'ghost',
      tone: 'warning',
      class: 'text-warning-soft-foreground hover:bg-warning/10 active:bg-warning/15',
    },

    // === REVEAL × tone (idle: muted transparent · hover/focus-visible: bordered pill revealed) ===
    // Idle text sits at reduced emphasis (muted-foreground / tone-tinted); hover & focus-visible
    // resolve the border + a surface background + full-emphasis foreground so a bordered pill
    // "appears". neutral is the common case (borderless icon affordance).
    /* The `/70` idle alpha is the intended de-emphasis and is kept; only the token under it
       changes, which is what lifts idle `warning` off 1.56:1. */
    {
      variant: 'reveal',
      tone: 'primary',
      class:
        'text-primary-soft-foreground/70 hover:border-border active:border-border hover:bg-background hover:text-primary-soft-foreground active:text-primary-soft-foreground focus-visible:border-border focus-visible:bg-background focus-visible:text-primary-soft-foreground active:bg-muted/70',
    },
    {
      variant: 'reveal',
      tone: 'neutral',
      class:
        'text-muted-foreground hover:border-border active:border-border hover:bg-background hover:text-foreground active:text-foreground focus-visible:border-border focus-visible:bg-background focus-visible:text-foreground active:bg-muted/70',
    },
    {
      variant: 'reveal',
      tone: 'danger',
      class:
        'text-destructive-soft-foreground/70 hover:border-border active:border-border hover:bg-background hover:text-destructive-soft-foreground active:text-destructive-soft-foreground focus-visible:border-border focus-visible:bg-background focus-visible:text-destructive-soft-foreground active:bg-muted/70',
    },
    {
      variant: 'reveal',
      tone: 'success',
      class:
        'text-success-soft-foreground/70 hover:border-border active:border-border hover:bg-background hover:text-success-soft-foreground active:text-success-soft-foreground focus-visible:border-border focus-visible:bg-background focus-visible:text-success-soft-foreground active:bg-muted/70',
    },
    {
      variant: 'reveal',
      tone: 'warning',
      class:
        'text-warning-soft-foreground/70 hover:border-border active:border-border hover:bg-background hover:text-warning-soft-foreground active:text-warning-soft-foreground focus-visible:border-border focus-visible:bg-background focus-visible:text-warning-soft-foreground active:bg-muted/70',
    },

    // === LINK × tone (h/padding/radius cleared by variant) ===
    { variant: 'link', tone: 'primary', class: 'text-primary-soft-foreground' },
    { variant: 'link', tone: 'neutral', class: 'text-foreground' },
    { variant: 'link', tone: 'danger', class: 'text-destructive-soft-foreground' },
    { variant: 'link', tone: 'success', class: 'text-success-soft-foreground' },
    { variant: 'link', tone: 'warning', class: 'text-warning-soft-foreground' },

    // === GLASS / GLASS-SURFACE × tone ===
    // neutral = the image-overlay default: fixed dark wash + light text (reads over any imagery).
    {
      variant: ['glass', 'glass-surface'],
      tone: 'neutral',
      class: 'bg-shade-45 text-frost-70 hover:bg-shade-65 hover:text-white active:text-white active:bg-shade-75',
    },
    // Every other tone resolves through the shared `Tones.glass` palette (`bg-{tone}/30 text-{tone}-foreground`)
    // so `tone="success"` and per-instance `color` apply, plus a tone-matched hover / active wash.
    {
      variant: ['glass', 'glass-surface'],
      tone: 'primary',
      class: `${Tones.glass.primary} hover:bg-primary/45 active:bg-primary/55`,
    },
    {
      variant: ['glass', 'glass-surface'],
      tone: 'danger',
      class: `${Tones.glass.danger} hover:bg-destructive/45 active:bg-destructive/55`,
    },
    {
      variant: ['glass', 'glass-surface'],
      tone: 'success',
      class: `${Tones.glass.success} hover:bg-success/45 active:bg-success/55`,
    },
    {
      variant: ['glass', 'glass-surface'],
      tone: 'warning',
      class: `${Tones.glass.warning} hover:bg-warning/45 active:bg-warning/55`,
    },
    // glass-surface non-neutral tones swap the white hairline for a tone-accent border (50% alpha).
    { variant: 'glass-surface', tone: 'primary', class: 'border-primary/50' },
    { variant: 'glass-surface', tone: 'danger', class: 'border-destructive/50' },
    { variant: 'glass-surface', tone: 'success', class: 'border-success/50' },
    { variant: 'glass-surface', tone: 'warning', class: 'border-warning/50' },

    // A single-line button shrinks below its label in a tight row, as it did while the root clipped; xs keeps its
    // 24px floor.
    { wrap: false, size: ['sm', 'md', 'lg', 'xl'], class: 'min-w-0' },

    // === COARSE POINTER === every size reaches 44 x 44px without moving what it shows: an invisible `::before`
    // (`::after` is the unavailable slash) centred on the box takes the tap, so the box and its icon keep their size
    // and place, and a container's `--coarse-hit-gap` caps it so neighbours never share a tap. `relative` anchors it
    // and yields to a caller's own position class through `cn`. The root never clips (see `wrap`), so nothing cuts
    // the hit area and no overflow differs between the pointers. No shape changes size under touch.
    {
      variant: ['solid', 'soft', 'surface', 'outline', 'ghost', 'reveal', 'glass', 'glass-surface'],
      class: `relative ${CoarseHitArea.Before}`,
    },

    // === UNAVAILABLE === last, so the dashed border's colour beats every tone's own border colour.
    { unavailable: true, class: 'border-current/40' },
    // The icon shapes cross the icon with a slash, drawn by `::after` so the markup stays the consumer's; it keeps
    // the forced text colour, since forced colours would otherwise repaint its fill as `Canvas`.
    {
      unavailable: true,
      shape: ['square', 'circle'],
      class:
        'after:pointer-events-none after:absolute after:inset-x-[20%] after:top-1/2 after:h-0.5 after:-translate-y-1/2 after:rotate-45 after:rounded-full after:bg-current after:[forced-color-adjust:none]',
    },
  ],
  defaultVariants: {
    variant: 'solid',
    tone: 'primary',
    size: 'md',
    shape: 'default',
    fullWidth: false,
    wrap: false,
    unavailable: false,
  },
});

export type ButtonVariants = VariantProps<typeof buttonVariants>;

/* Compile-time lock: enum values ≡ tv variant/tone/shape/size value-sets (drift = type error). */
type AssertExact<A, B> = [A] extends [B] ? ([B] extends [A] ? true : never) : never;
const _assertButtonVariant: AssertExact<
  ButtonVariant,
  NonNullable<VariantProps<typeof buttonVariants>['variant']>
> = true;
const _assertButtonTone: AssertExact<ColorTone, NonNullable<VariantProps<typeof buttonVariants>['tone']>> = true;
const _assertButtonShape: AssertExact<ButtonShape, NonNullable<VariantProps<typeof buttonVariants>['shape']>> = true;
const _assertButtonSize: AssertExact<ButtonSize, NonNullable<VariantProps<typeof buttonVariants>['size']>> = true;
void _assertButtonVariant;
void _assertButtonTone;
void _assertButtonShape;
void _assertButtonSize;
