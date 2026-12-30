import { isError, isObjectLike, readMember } from './ErrorLike';

/** @internal The message used when normalization itself fails. */
export const UnknownErrorMessage = 'Unknown error';

/** Names a value by its constructor, `'value'` for a prototype-less object. */
function constructorNameOf(value: object): string {
  const constructor = readMember(value, 'constructor');
  const name = isObjectLike(constructor) ? readMember(constructor, 'name') : undefined;
  return typeof name === 'string' && name !== '' ? name : 'value';
}

/** Renders a value with no `message` as text, never `'[object Object]'` and never throwing. */
function stringifyUnknown(value: unknown): string {
  if (value === null) return 'null';
  if (value === undefined) return 'undefined';
  if (typeof value === 'string') return value;
  // A template literal throws on a symbol; `String()` does not.
  if (typeof value === 'symbol') return String(value);
  if (typeof value === 'function') {
    const name = readMember(value, 'name');
    return `[Function ${typeof name === 'string' && name !== '' ? name : 'anonymous'}]`;
  }
  if (!isObjectLike(value)) return String(value);

  try {
    const json = JSON.stringify(value);
    if (typeof json === 'string' && json !== '') return json;
  } catch {
    // A cycle, a `BigInt` member or a throwing `toJSON`.
  }
  return `[unserializable ${constructorNameOf(value)}]`;
}

/** Rebuilds an error-like value as an `Error`, keeping its `name`, `stack`, `code` and `cause`. */
function adoptErrorLike(source: object, message: string): Error {
  const cause = readMember(source, 'cause');
  // `{ cause: undefined }` would install an own `cause` member.
  const error = (cause === undefined ? new Error(message) : new Error(message, { cause })) as Error & {
    code?: string | number;
  };

  const name = readMember(source, 'name');
  if (typeof name === 'string' && name !== '') error.name = name;

  const stack = readMember(source, 'stack');
  if (typeof stack === 'string' && stack !== '') error.stack = stack;

  const code = readMember(source, 'code');
  if (typeof code === 'string' || typeof code === 'number') error.code = code;

  return error;
}

/**
 * Normalizes any caught value into an `Error`; never throws.
 *
 * @remarks An `Error` passes through by identity, so a subclass such as `ApiError` is kept.
 */
export function toError(value: unknown): Error {
  try {
    if (isError(value)) return value;

    if (isObjectLike(value)) {
      const message = readMember(value, 'message');
      if (typeof message === 'string') return adoptErrorLike(value, message);
    }

    return new Error(stringifyUnknown(value));
  } catch {
    return new Error(UnknownErrorMessage);
  }
}
