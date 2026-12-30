import type { PositionFailureCode } from '../PositionFailureCode';

/** Defines a failed position request: its code, and the platform error where there is one. */
export type PositionFailure =
  | { readonly code: typeof PositionFailureCode.Denied }
  | { readonly code: typeof PositionFailureCode.Unavailable }
  | { readonly code: typeof PositionFailureCode.Timeout }
  | { readonly code: typeof PositionFailureCode.Unsupported }
  | { readonly code: typeof PositionFailureCode.Failed; readonly error: Error };
