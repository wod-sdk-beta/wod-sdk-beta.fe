import { ScreenFailureCode } from './enums/ScreenFailureCode';

export type { ScreenFailure } from './models/ScreenFailure';
export type { ScreenRequestResult } from './models/ScreenRequestResult';

/** Defines the outcome of a screen request as one word, for a consumer's own copy map. */
export const ScreenStatus = {
  /** Refers to a request the platform accepted. */
  Ok: 'ok',
  ...ScreenFailureCode,
} as const;

export type ScreenStatus = (typeof ScreenStatus)[keyof typeof ScreenStatus];
