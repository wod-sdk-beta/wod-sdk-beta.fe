import type { Result } from '../../results';
import type { ShareFailure } from './ShareFailure';

/** Defines the completed share, or its typed failure. */
export type ShareSendResult = Result<void, ShareFailure>;
