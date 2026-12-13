import type { PositionFailureCode } from '../PositionFailureCode';

/** Expected reasons the operation could not produce its requested value. */
export type PositionFailure =
  | { readonly code: typeof PositionFailureCode.Denied }
  | { readonly code: typeof PositionFailureCode.Unavailable }
  | { readonly code: typeof PositionFailureCode.Timeout }
  | { readonly code: typeof PositionFailureCode.Unsupported }
  | { readonly code: typeof PositionFailureCode.Failed; readonly error: Error };
