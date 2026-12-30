import { readMember } from './ErrorLike';

/** The message shown when a caught value carries nothing readable, or the fallback is blank. */
export const DefaultErrorMessage = 'Something went wrong';

/** Returns trimmed text worth showing; blank and `'[object Object]'` are not. */
function usableMessage(candidate: unknown): string | undefined {
  if (typeof candidate !== 'string') return undefined;
  const trimmed = candidate.trim();
  if (trimmed === '' || trimmed === '[object Object]') return undefined;
  return trimmed;
}

/**
 * Returns the message a UI can show for a caught value, else `fallback`; never throws.
 *
 * @remarks Unlike `toError` it never stringifies: a value with no message yields the fallback.
 */
export function getErrorMessage(value: unknown, fallback: string = DefaultErrorMessage): string {
  try {
    const direct = usableMessage(value);
    if (direct !== undefined) return direct;

    return usableMessage(readMember(value, 'message')) ?? usableMessage(fallback) ?? DefaultErrorMessage;
  } catch {
    return DefaultErrorMessage;
  }
}
