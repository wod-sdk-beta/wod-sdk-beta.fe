import type { Result } from '../../results';
import type { ClipboardFailure } from './ClipboardFailure';

/** Defines the completed read of the clipboard text, or its typed failure. */
export type ClipboardReadTextResult = Result<string, ClipboardFailure>;
