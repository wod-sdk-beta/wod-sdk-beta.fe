import type { Result } from '../../results';
import type { OrientationLockFailure } from './OrientationLockFailure';

/** Defines the completed orientation lock, or its typed failure. */
export type OrientationLockResult = Result<void, OrientationLockFailure>;
