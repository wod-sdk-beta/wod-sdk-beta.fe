import type { Result } from '../../results';
import type { ValidationFailure } from './ValidationFailure';

/** Defines a parsed value, or its validation failure. */
export type ValidatorParseResult<T> = Result<T, ValidationFailure>;
