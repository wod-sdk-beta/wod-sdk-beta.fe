import type { Tone } from './Tone';

/** Defines the tones a control takes: the shared `Tone` without `info`. */
export type ColorTone = Exclude<Tone, typeof Tone.Info>;
