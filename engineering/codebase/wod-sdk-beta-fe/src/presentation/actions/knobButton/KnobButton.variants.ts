import { Align, CoarseHitArea, FocusRing, tv } from '../../../foundation/styles';

/** Defines the fill of a `KnobButton`'s knob. */
export const KnobTone = {
  /** Refers to a tinted primary fill. */
  Soft: 'soft',
  /** Refers to a solid primary fill. */
  Solid: 'solid',
  /** Refers to a card fill with a primary icon. */
  Outline: 'outline',
  /** Refers to a card fill with a muted icon, for a knob at rest. */
  Off: 'off',
  /** Refers to a card fill with a foreground icon, for a stop control. */
  Stop: 'stop',
  /** Refers to a solid destructive fill. */
  Danger: 'danger',
} as const;

export type KnobTone = (typeof KnobTone)[keyof typeof KnobTone];

/** Defines the colouring of a `KnobButton`'s track. */
export const KnobTrackTone = {
  /** Refers to a tinted primary track. */
  On: 'on',
  /** Refers to a clear track with foreground words. */
  Neutral: 'neutral',
  /** Refers to a clear track with muted words. */
  Off: 'off',
  /** Refers to a tinted destructive track. */
  Danger: 'danger',
} as const;

export type KnobTrackTone = (typeof KnobTrackTone)[keyof typeof KnobTrackTone];

/** `KnobButton`'s track, knob and words. The knob sits 3px inside the 1px border at either end of the track. */
export const knobButtonVariants = tv({
  slots: {
    root: [
      'relative inline-flex h-[42px] w-full min-w-0 items-center rounded-full border text-xs font-semibold',
      'whitespace-nowrap transition-colors select-none disabled:cursor-not-allowed',
      CoarseHitArea.After,
      FocusRing.Default,
    ],
    knob: [
      'pointer-events-none absolute top-1/2 flex size-[34px] -translate-y-1/2 items-center justify-center',
      'rounded-full transition-[inset-inline-start] duration-200 ease-out motion-reduce:transition-none',
    ],
    words: 'flex min-w-0 flex-1 items-center justify-center gap-1.5 overflow-hidden',
  },
  variants: {
    knobSide: {
      [Align.Start]: { knob: 'start-[3px]', words: 'ps-[46px] pe-3.5' },
      [Align.End]: { knob: 'start-[calc(100%-37px)]', words: 'ps-3.5 pe-[46px]' },
    },
    tone: {
      [KnobTrackTone.On]: {
        root: 'border-primary/45 bg-primary/16 text-primary-soft-foreground enabled:hover:bg-primary/22',
      },
      [KnobTrackTone.Neutral]: { root: 'border-border bg-transparent text-foreground enabled:hover:bg-muted/50' },
      [KnobTrackTone.Off]: { root: 'border-border bg-transparent text-muted-foreground enabled:hover:bg-muted/50' },
      [KnobTrackTone.Danger]: {
        root: [
          'border-destructive/30 bg-destructive-soft text-destructive-soft-foreground',
          'enabled:hover:bg-destructive-soft/80',
        ],
      },
    },
    knobTone: {
      [KnobTone.Soft]: { knob: 'bg-primary/30 text-primary-soft-foreground' },
      [KnobTone.Solid]: { knob: 'bg-primary text-primary-foreground' },
      [KnobTone.Outline]: { knob: 'border border-border bg-card text-primary-soft-foreground shadow-xs' },
      [KnobTone.Off]: { knob: 'border border-border bg-card text-muted-foreground' },
      [KnobTone.Stop]: { knob: 'border border-border bg-card text-foreground shadow-xs' },
      [KnobTone.Danger]: { knob: 'bg-destructive text-destructive-foreground' },
    },
    isDisabled: { true: { root: 'opacity-35 grayscale' } },
  },
  defaultVariants: { tone: KnobTrackTone.Neutral, knobTone: KnobTone.Outline },
});
