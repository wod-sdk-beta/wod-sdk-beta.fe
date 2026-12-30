import type { ShareFailureCode } from '../ShareFailureCode';

/** Defines a failed share: its code, and the platform error where there is one. */
export type ShareFailure =
  | { readonly code: typeof ShareFailureCode.Cancelled }
  | { readonly code: typeof ShareFailureCode.Unsupported }
  | { readonly code: typeof ShareFailureCode.Denied; readonly error: Error }
  | { readonly code: typeof ShareFailureCode.Failed; readonly error: Error };
