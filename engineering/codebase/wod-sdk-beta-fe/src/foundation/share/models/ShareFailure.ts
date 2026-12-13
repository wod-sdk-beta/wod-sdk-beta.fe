import type { ShareFailureCode } from '../ShareFailureCode';

/** Expected reasons the operation could not produce its requested value. */
export type ShareFailure =
  | { readonly code: typeof ShareFailureCode.Cancelled }
  | { readonly code: typeof ShareFailureCode.Unsupported }
  | { readonly code: typeof ShareFailureCode.Failed; readonly error: Error };
