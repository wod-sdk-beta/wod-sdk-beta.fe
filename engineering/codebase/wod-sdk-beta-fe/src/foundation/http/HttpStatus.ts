/** Defines the HTTP statuses a client reads. */
export const HttpStatus = {
  /** Refers to the success status (200), the first of the success range. */
  Ok: 200,
  /** Refers to the multiple choices status (300), the first past the success range. */
  MultipleChoices: 300,
  /** Refers to the bad request status (400). */
  BadRequest: 400,
  /** Refers to the unauthorized status (401). */
  Unauthorized: 401,
  /** Refers to the forbidden status (403). */
  Forbidden: 403,
  /** Refers to the not found status (404). */
  NotFound: 404,
  /** Refers to the conflict status (409). */
  Conflict: 409,
  /** Refers to the unprocessable entity status (422). */
  UnprocessableEntity: 422,
  /** Refers to the too many requests status (429). */
  TooManyRequests: 429,
  /** Refers to the internal server error status (500). */
  InternalServerError: 500,
  /** Refers to the bad gateway status (502). */
  BadGateway: 502,
  /** Refers to the service unavailable status (503). */
  ServiceUnavailable: 503,
  /** Refers to the gateway timeout status (504). */
  GatewayTimeout: 504,
} as const;

export type HttpStatus = (typeof HttpStatus)[keyof typeof HttpStatus];
