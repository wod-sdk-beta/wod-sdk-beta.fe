import type { ScreenFailureCode } from '../enums/ScreenFailureCode';

/** Defines a failed screen request: its code, and the platform error where there is one. */
export type ScreenFailure =
  | { readonly code: typeof ScreenFailureCode.Unsupported }
  | { readonly code: typeof ScreenFailureCode.Denied; readonly error: Error }
  | { readonly code: typeof ScreenFailureCode.RequiresGesture; readonly error: Error }
  | { readonly code: typeof ScreenFailureCode.Failed; readonly error: Error };
