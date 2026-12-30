import type { Result } from '../../results';
import type { ClipboardReadItem } from '../ClipboardResult';
import type { ClipboardFailure } from './ClipboardFailure';

/** Defines the completed read of every clipboard payload, or its typed failure. */
export type ClipboardReadItemsResult = Result<ReadonlyArray<ClipboardReadItem>, ClipboardFailure>;
