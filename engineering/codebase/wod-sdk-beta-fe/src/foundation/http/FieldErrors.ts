import { FluentValidationCodes, FluentValidationParameters, type FieldIssue } from '../validators/RuleCodes';

import { ApiError } from './ApiError';
import type { ApiFailure } from './ApiFailure';

/** Maps a server's rule code onto the vocabulary; an unknown one passes through. */
function normalizeCode(code: unknown): string | undefined {
  if (typeof code !== 'string' || code.length === 0) return undefined;
  return Object.hasOwn(FluentValidationCodes, code) ? FluentValidationCodes[code] : code;
}

/** Renames operand keys onto the vocabulary's, such as `MaxLength` to `max`. */
function normalizeParams(params: unknown): Readonly<Record<string, unknown>> | undefined {
  if (params === null || typeof params !== 'object' || Array.isArray(params)) return undefined;
  const normalized: Record<string, unknown> = Object.create(null);
  let count = 0;
  for (const [key, value] of Object.entries(params as Record<string, unknown>)) {
    const name = Object.hasOwn(FluentValidationParameters, key) ? FluentValidationParameters[key]! : key;
    normalized[name] = value;
    count += 1;
  }
  return count > 0 ? normalized : undefined;
}

/**
 * Reads the field failures of an error's problem body with their rule codes; `{}` when it has none.
 *
 * @remarks Takes the ModelState map, which has no codes, and the WoD `[{ property, message, code }]` array.
 */
export function fieldIssues(error: unknown): Record<string, Array<FieldIssue>> {
  const failure = error instanceof ApiError ? error.failure : error;
  if (failure === null || typeof failure !== 'object' || !('problem' in failure)) return {};
  const errors = (failure as ApiFailure).problem?.errors;

  if (Array.isArray(errors)) {
    const map: Record<string, Array<FieldIssue>> = Object.create(null);
    for (const entry of errors as Array<unknown>) {
      if (entry === null || typeof entry !== 'object') continue;
      const { property, message, code, params } = entry as {
        property?: unknown;
        message?: unknown;
        code?: unknown;
        params?: unknown;
      };
      if (typeof property !== 'string' || typeof message !== 'string') continue;
      (map[property] ??= []).push({
        message,
        code: normalizeCode(code),
        params: normalizeParams(params),
      });
    }
    return map;
  }

  if (errors !== null && typeof errors === 'object') {
    const map: Record<string, Array<FieldIssue>> = Object.create(null);
    for (const [field, value] of Object.entries(errors)) {
      // The ModelState shape has messages only, so these render as the server wrote them.
      const issues = (Array.isArray(value) ? value : [value])
        .filter((item): item is string => typeof item === 'string')
        .map((message) => ({ message }));
      if (issues.length > 0) map[field] = issues;
    }
    return map;
  }

  return {};
}

/** Reads the field messages of a problem body, without the codes `fieldIssues` keeps. */
export function fieldErrors(error: unknown): Record<string, Array<string>> {
  const issues = fieldIssues(error);
  const map: Record<string, Array<string>> = Object.create(null);
  for (const [field, entries] of Object.entries(issues)) {
    map[field] = entries.map((issue) => issue.message);
  }
  return map;
}
