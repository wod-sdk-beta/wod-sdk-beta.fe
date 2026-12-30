import type { Result } from '../../results';
import type { ShareOutcome } from '../ShareOutcome';
import type { ShareFailure } from './ShareFailure';

/** Defines the completed share-or-copy: how it reached the user, or its typed failure. */
export type ShareSendOrCopyResult = Result<ShareOutcome, ShareFailure>;
