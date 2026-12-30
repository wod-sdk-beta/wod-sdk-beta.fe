import type { ClipboardFailureCode } from '../ClipboardFailureCode';

/** Defines a failed clipboard operation: its code, and the platform error where there is one. */
export type ClipboardFailure =
  | { readonly code: typeof ClipboardFailureCode.Denied; readonly error: Error }
  | { readonly code: typeof ClipboardFailureCode.Unsupported }
  | { readonly code: typeof ClipboardFailureCode.Failed; readonly error: Error };
