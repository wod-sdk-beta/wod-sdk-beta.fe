import { Tone } from './Tone';

/** Defines how severe a message or a status is. */
export const Severity = {
  /** Refers to a neutral, non-semantic message. */
  Neutral: Tone.Neutral,
  /** Refers to an informational message. */
  Info: Tone.Info,
  /** Refers to a positive / success message. */
  Success: Tone.Success,
  /** Refers to a caution / warning message. */
  Warning: Tone.Warning,
  /** Refers to a destructive / error message. */
  Danger: Tone.Danger,
} as const;

export type Severity = (typeof Severity)[keyof typeof Severity];
