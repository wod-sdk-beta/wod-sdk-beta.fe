import type { Result } from '../../results';
import type { ClipboardFailure } from './ClipboardFailure';

/** Defines the completed clipboard write, or its typed failure. */
export type ClipboardWriteResult = Result<void, ClipboardFailure>;
