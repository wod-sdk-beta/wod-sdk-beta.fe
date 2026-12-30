import { PositionFailureCode } from './PositionFailureCode';

/** Defines the outcome of a position request as one word. */
export const PositionStatus = {
  /** Refers to a fix. */
  Ok: 'ok',
  ...PositionFailureCode,
} as const;

export type PositionStatus = (typeof PositionStatus)[keyof typeof PositionStatus];
