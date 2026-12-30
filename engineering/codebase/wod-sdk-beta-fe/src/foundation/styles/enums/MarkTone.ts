import { Tone } from './Tone';

/** Defines the tone of a data mark, such as a sparkline or a waveform. */
export const MarkTone = {
  /** Refers to the primary brand color. */
  Primary: Tone.Primary,
  /** Refers to the positive / confirmation color. */
  Success: Tone.Success,
  /** Refers to the caution color. */
  Warning: Tone.Warning,
  /** Refers to the destructive / error color. */
  Danger: Tone.Danger,
  /** Refers to the muted grey color. */
  Neutral: Tone.Neutral,
  /** Refers to the inherited `currentColor`. */
  Current: 'current',
} as const;

export type MarkTone = (typeof MarkTone)[keyof typeof MarkTone];
