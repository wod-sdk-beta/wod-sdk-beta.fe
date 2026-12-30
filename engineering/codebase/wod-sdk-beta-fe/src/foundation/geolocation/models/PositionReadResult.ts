import type { Result } from '../../results';
import type { Position } from './Coordinates';
import type { PositionFailure } from './PositionFailure';

/** Defines the completed position request: a fix, or its typed failure. */
export type PositionReadResult = Result<Position, PositionFailure>;
