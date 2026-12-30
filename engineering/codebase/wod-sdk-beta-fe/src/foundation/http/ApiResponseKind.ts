/** Defines how a response body is read. */
export const ApiResponseKind = {
  /** Refers to a JSON body handed to the decoder. */
  Json: 'json',
  /** Refers to a JSON body that may be absent, read as `null`. */
  OptionalJson: 'optionalJson',
  /** Refers to a body that must be empty. */
  Empty: 'empty',
  /** Refers to a text body. */
  Text: 'text',
  /** Refers to a `Blob` body. */
  Blob: 'blob',
  /** Refers to raw bytes. */
  ArrayBuffer: 'arrayBuffer',
} as const;

export type ApiResponseKind = (typeof ApiResponseKind)[keyof typeof ApiResponseKind];
