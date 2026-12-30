import { DefaultMaxCauseDepth, flattenErrorChain } from './ErrorChain';
import { readMember } from './ErrorLike';
import { UnknownErrorMessage } from './ToError';

/** Defines the JSON-safe projection of an error: plain values, no getters, no cycles. */
export interface SerializedError {
  /** The source's `name`, or `'Error'` when it had none. */
  readonly name: string;

  /** The source's `message`, or `''` when it had none. */
  readonly message: string;

  /** The stack trace, omitted when the source had none. */
  readonly stack?: string;

  /** The source's string or number `code`; another type is dropped. */
  readonly code?: string | number;

  /** The wrapped failure; omitted at the root, at the depth cap and on a cycle. */
  readonly cause?: SerializedError;
}

/** Projects one link, with the already serialized inner one. */
function projectLink(error: Error, cause: SerializedError | undefined): SerializedError {
  const name = readMember(error, 'name');
  const message = readMember(error, 'message');
  const stack = readMember(error, 'stack');
  const code = readMember(error, 'code');

  return {
    name: typeof name === 'string' && name !== '' ? name : 'Error',
    message: typeof message === 'string' ? message : '',
    ...(typeof stack === 'string' && stack !== '' ? { stack } : {}),
    ...(typeof code === 'string' || typeof code === 'number' ? { code } : {}),
    ...(cause !== undefined ? { cause } : {}),
  };
}

/**
 * Projects a caught value into a plain object for a logger or a telemetry sink; never throws.
 *
 * @param error The caught value.
 * @param maxDepth The most links of the `cause` chain kept.
 * @remarks `JSON.stringify(new Error())` is `{}`, so serialize before shipping an error off the device.
 */
export function serializeError(error: unknown, maxDepth: number = DefaultMaxCauseDepth): SerializedError {
  try {
    let serialized: SerializedError | undefined;
    // From the root to the head, so each link gets its inner one already built.
    for (const link of [...flattenErrorChain(error, maxDepth)].reverse()) {
      serialized = projectLink(link, serialized);
    }
    return serialized ?? { name: 'Error', message: UnknownErrorMessage };
  } catch {
    return { name: 'Error', message: UnknownErrorMessage };
  }
}
