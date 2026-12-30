import { ApiFailureCode, ApiFailureFactory, type ApiFailure } from './ApiFailure';

/** An `ApiFailure` as an `Error`, for a third-party API that takes a rejection. */
export class ApiError extends Error {
  // `declare`: a field of its own would add a class-field helper to every bundle built for an older browser.
  /** The failure this error carries. */
  declare readonly failure: ApiFailure;
  /** The HTTP status; 0 without an answer. */
  declare readonly status: number;
  /** The unchecked response body. */
  declare readonly problem: Readonly<Record<string, unknown>> | null;

  /** Wraps a failure. */
  constructor(failure: ApiFailure);
  /** Builds the failure of a status and a problem body. */
  constructor(status: number, problem: Readonly<Record<string, unknown>> | null);
  constructor(input: ApiFailure | number, problem: Readonly<Record<string, unknown>> | null = null) {
    const failure =
      typeof input === 'number'
        ? ApiFailureFactory.create(
            input === 0 ? ApiFailureCode.Transport : ApiFailureCode.Http,
            { status: input, headers: new Headers() },
            problem,
          )
        : input;
    super(failure.message);
    this.failure = failure;
    this.status = failure.status;
    this.problem = failure.problem;
    this.name = 'ApiError';
    // Keeps `instanceof` true where `Error` is compiled to ES5.
    Object.setPrototypeOf(this, ApiError.prototype);
  }
}
