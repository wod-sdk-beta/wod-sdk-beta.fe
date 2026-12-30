/** Defines the request methods the SDK sends. */
export const HttpMethod = {
  /** Refers to reading a resource. */
  Get: 'GET',
  /** Refers to reading the headers alone. */
  Head: 'HEAD',
  /** Refers to asking what a resource allows. */
  Options: 'OPTIONS',
  /** Refers to creating a resource or running an action. */
  Post: 'POST',
  /** Refers to replacing a resource. */
  Put: 'PUT',
  /** Refers to updating part of a resource. */
  Patch: 'PATCH',
  /** Refers to removing a resource. */
  Delete: 'DELETE',
} as const;

export type HttpMethod = (typeof HttpMethod)[keyof typeof HttpMethod];
