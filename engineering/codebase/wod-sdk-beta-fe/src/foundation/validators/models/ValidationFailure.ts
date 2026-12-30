import type { AppError } from '../../results';
import type { ValidationIssue } from '../ValidationOutcome';

/** Defines a failed validation with every issue found. */
export interface ValidationFailure extends AppError {
  /** Every issue, in traversal order. */
  readonly issues: ReadonlyArray<ValidationIssue>;
}
