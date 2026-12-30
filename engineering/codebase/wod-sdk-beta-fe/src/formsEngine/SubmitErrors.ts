import { AppErrorFactory, type AppError } from '../foundation/results';
import type { FieldIssue, ResolveValidationMessage } from '../foundation/validators';

import { formatPath, parsePath } from './Paths';

/* Maps a submit error onto form fields, leaving the rest in `submitError`, for every adapter. */

/** One mapped failure: a bare message, or the wide form carrying its rule code and operands. */
export type SubmitFieldEntry = string | FieldIssue;

/** What a `mapSubmitError` returns — server path → its failures. */
export type SubmitErrorMap = Record<string, ReadonlyArray<SubmitFieldEntry>>;

/** Rewrites a server error path onto a form path, camelCasing each property segment. */
export function defaultMapFieldPath(serverPath: string): string {
  const segments = parsePath(serverPath).map((segment) =>
    typeof segment === 'string' && segment.length > 0 ? segment.charAt(0).toLowerCase() + segment.slice(1) : segment,
  );
  return formatPath(segments);
}

/** Converts unexpected delegate throws into a safe failure without rendering exception text. */
export function toSubmitError(_error: unknown, fallbackMessage?: string): AppError {
  const failure = AppErrorFactory.unexpected();
  return fallbackMessage ? { ...failure, message: fallbackMessage } : failure;
}

/** The outcome of resolving a thrown submit error: per-field server errors + the form-level remainder. */
export interface SubmitFailureResolution {
  /** Mapped messages whose form path matched a field — apply as the server-error overlay. */
  readonly fieldErrors: Record<string, ReadonlyArray<string>>;
  /** The coerced failure when fields did not fully represent it; `null` when every mapped path landed. */
  readonly submitError: AppError | null;
}

/** Widens a mapped entry to the issue shape — a bare string is a failure that reported no rule code. */
function toIssue(entry: SubmitFieldEntry): FieldIssue {
  return typeof entry === 'string' ? { message: entry } : entry;
}

/**
 * Maps and places a submit error; anything unplaced also goes to `submitError`.
 * @remarks `resolveMessage` words each failure after its path rewrite; omitted, the server's text stays.
 */
export function resolveSubmitFailure(
  error: AppError,
  mapSubmitError: (error: unknown) => SubmitErrorMap,
  mapFieldPath: (serverPath: string) => string,
  isKnownField: (path: string) => boolean,
  resolveMessage?: ResolveValidationMessage,
): SubmitFailureResolution {
  const mapped = mapSubmitError(error);
  const matched: Record<string, Array<string>> = Object.create(null);
  let unplaced = false;
  for (const [serverPath, entries] of Object.entries(mapped)) {
    const formPath = mapFieldPath(serverPath);
    if (isKnownField(formPath)) {
      const messages = entries.map((entry) => {
        const issue = toIssue(entry);
        return resolveMessage ? resolveMessage(issue, formPath) : issue.message;
      });
      (matched[formPath] ??= []).push(...messages);
    } else {
      unplaced = true;
    }
  }
  const hasMatches = Object.keys(matched).length > 0;
  return {
    fieldErrors: matched,
    submitError: !hasMatches || unplaced ? error : null,
  };
}
