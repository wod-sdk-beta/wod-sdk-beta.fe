import { fieldIssues } from './FieldErrors';
import type { ProblemDetails } from './models/ProblemDetails';

/** Defines how display text is read from a problem-details body. */
export interface ProblemTextOptions {
  /** Reads the first field message before `detail` and `title`; on by default. */
  readonly showFields?: boolean;

  /** The display label per field property; a labelled field message reads `{label}: {message}`. */
  readonly labels?: Readonly<Record<string, string>>;

  /** The longest text shown; a longer one reads as diagnostics. 300 by default. */
  readonly maxLength?: number;

  /** A prefix to remove before the length check, such as `/^Deployment rejected: /`. */
  readonly strip?: RegExp;
}

/** Extends `ProblemDetails` with the reads a failure message needs. */
export const ProblemDetailsExtensions = {
  /** @internal The longest server text shown when the caller sets no `maxLength`. */
  MaxTextLength: 300,

  /** @internal Control characters and bidirectional overrides, removed from server text. */
  ControlCharacters: /[\p{Cc}‪-‮⁦-⁩]/gu,

  /** Returns the problem body a failure carries, or `null`. */
  of(failure: unknown): Readonly<ProblemDetails> | null {
    if (failure === null || typeof failure !== 'object' || !('problem' in failure)) return null;
    const problem: unknown = failure.problem;
    return problem !== null && typeof problem === 'object' && !Array.isArray(problem)
      ? (problem as Readonly<ProblemDetails>)
      : null;
  },

  /**
   * Picks the text a person can read: the first field message, else `detail`, else `title`.
   *
   * @param problem The problem body.
   * @param options The labels, limits and the prefix to remove.
   */
  text(problem: Readonly<ProblemDetails> | null | undefined, options: ProblemTextOptions = {}): string | undefined {
    if (!problem) return undefined;

    const maxLength = options.maxLength ?? ProblemDetailsExtensions.MaxTextLength;
    const clean = (value: unknown): string | undefined => {
      if (typeof value !== 'string') return undefined;
      let text = value.replace(ProblemDetailsExtensions.ControlCharacters, '');
      if (options.strip) text = text.replace(options.strip, '');
      text = text.trim();
      return text.length > 0 && text.length <= maxLength ? text : undefined;
    };

    if (options.showFields !== false) {
      for (const [property, issues] of Object.entries(fieldIssues({ problem }))) {
        for (const issue of issues) {
          const message = clean(issue.message);
          if (message === undefined) continue;
          const label =
            options.labels !== undefined && Object.hasOwn(options.labels, property)
              ? options.labels[property]
              : undefined;
          return label ? `${label}: ${message}` : message;
        }
      }
    }

    return clean(problem.detail) ?? clean(problem.title);
  },
} as const;
