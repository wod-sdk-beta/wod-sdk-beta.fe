import { AppErrorFactory, type AppError } from '../results';
import { HttpStatus } from './HttpStatus';

/** Defines why a request failed. */
export const ApiFailureCode = {
  /** Refers to an answer with a non-success status. */
  Http: 'http',
  /** Refers to a request or a body that never arrived. */
  Transport: 'transport',
  /** Refers to a request the caller or its session cancelled. */
  Cancelled: 'cancelled',
  /** Refers to a passed deadline. */
  Timeout: 'timeout',
  /** Refers to an answer that does not match the contract. */
  Protocol: 'protocol',
  /** Refers to a request body that could not be encoded. */
  Validation: 'validation',
} as const;

export type ApiFailureCode = (typeof ApiFailureCode)[keyof typeof ApiFailureCode];

/** Defines the request behind a failure, which a report or a log line names it by. */
export interface ApiFailureRequest {
  /** The upper case HTTP method. */
  readonly method: string;
  /** The requested URL without its query or fragment, so no parameter or credential. */
  readonly url: string;
}

/** Defines a display-safe failure with its transport diagnostics kept apart. */
export interface ApiFailure extends AppError {
  /** Why the request failed. */
  readonly code: ApiFailureCode;
  /** The HTTP status; 0 without an answer. */
  readonly status: number;
  /** The response headers; empty without an answer. */
  readonly headers: Readonly<Record<string, string>>;
  /** The unchecked response body; its numbers follow the JSON codec. */
  readonly problem: Readonly<Record<string, unknown>> | null;
  /** The request that failed; absent when the client never reached the transport. */
  readonly request?: ApiFailureRequest;
}

/** Checks whether a problem body carries field errors: a non-empty `errors` list or map. */
function hasFieldErrors(problem: Readonly<Record<string, unknown>> | null): boolean {
  const errors = problem?.['errors'];
  return typeof errors === 'object' && errors !== null && Object.keys(errors).length > 0;
}

/** Builds API failures with their display-safe messages. */
export const ApiFailureFactory = {
  /** Creates a failure of `code`, reading its message from the status and the problem body. */
  create(
    code: ApiFailureCode,
    response?: Pick<Response, 'status' | 'headers'>,
    problem: Readonly<Record<string, unknown>> | null = null,
  ): ApiFailure {
    const status = response?.status ?? 0;
    const error =
      code === ApiFailureCode.Cancelled
        ? AppErrorFactory.cancelled()
        : code === ApiFailureCode.Timeout
          ? AppErrorFactory.timeout()
          : code === ApiFailureCode.Validation
            ? AppErrorFactory.validation()
            : status === HttpStatus.Unauthorized
              ? AppErrorFactory.unauthorized()
              : status === HttpStatus.Forbidden
                ? AppErrorFactory.forbidden()
                : status === HttpStatus.NotFound
                  ? AppErrorFactory.notFound()
                  : status === HttpStatus.Conflict
                    ? AppErrorFactory.conflict()
                    : (status === HttpStatus.BadRequest || status === HttpStatus.UnprocessableEntity) &&
                        hasFieldErrors(problem)
                      ? AppErrorFactory.validation()
                      : code === ApiFailureCode.Transport ||
                          status === HttpStatus.TooManyRequests ||
                          status >= HttpStatus.InternalServerError
                        ? AppErrorFactory.unavailable()
                        : AppErrorFactory.unexpected();
    return { ...error, code, status, headers: Object.fromEntries(response?.headers ?? []), problem };
  },
} as const;
