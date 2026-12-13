import type { ClipboardFailureCode } from '../ClipboardFailureCode';

/** Expected reasons the operation could not produce its requested value. */
export type ClipboardFailure =
  | { readonly code: typeof ClipboardFailureCode.Denied; readonly error: Error }
  | { readonly code: typeof ClipboardFailureCode.Unsupported }
  | { readonly code: typeof ClipboardFailureCode.Failed; readonly error: Error };
