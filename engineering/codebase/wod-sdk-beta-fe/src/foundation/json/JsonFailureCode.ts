/** Defines why the lossless JSON codec failed. */
export const JsonFailureCode = {
  /** Refers to malformed JSON text or a malformed numeric token. */
  InvalidSyntax: 'invalidSyntax',
  /** Refers to one object declaring a key twice. */
  DuplicateKey: 'duplicateKey',
  /** Refers to a document past a size, depth or token budget. */
  ResourceLimit: 'resourceLimit',
  /** Refers to a value the codec does not encode. */
  UnsupportedValue: 'unsupportedValue',
  /** Refers to a value that contains itself. */
  CircularReference: 'circularReference',
} as const;

export type JsonFailureCode = (typeof JsonFailureCode)[keyof typeof JsonFailureCode];
