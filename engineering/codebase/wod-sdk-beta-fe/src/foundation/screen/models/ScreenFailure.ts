import type { ScreenFailureCode } from '../enums/ScreenFailureCode';

/** Expected reasons the operation could not produce its requested value. */
export type ScreenFailure =
  | { readonly code: typeof ScreenFailureCode.Unsupported }
  | { readonly code: typeof ScreenFailureCode.Denied; readonly error: Error }
  | { readonly code: typeof ScreenFailureCode.RequiresGesture; readonly error: Error }
  | { readonly code: typeof ScreenFailureCode.Failed; readonly error: Error };
