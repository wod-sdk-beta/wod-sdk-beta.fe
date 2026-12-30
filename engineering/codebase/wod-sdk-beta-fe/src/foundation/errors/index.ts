// errors capability: turns an `unknown` caught value into something structured, and never throws (Errors.spec.md).
export { isErrorLike, type ErrorLike } from './ErrorLike';
export { toError } from './ToError';
export { getErrorMessage, DefaultErrorMessage } from './ErrorMessage';
export { getErrorCause, flattenErrorChain, DefaultMaxCauseDepth } from './ErrorChain';
export { isAbortError, isTimeoutError } from './ErrorRecognizers';
export { readErrorStatus } from './ErrorStatus';
export { serializeError, type SerializedError } from './SerializeError';
