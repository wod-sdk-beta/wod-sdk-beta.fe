/** Defines how a type-only check reads an extension token, which it cannot verify. */
export const ExtensionTokenPolicy = {
  /** Refers to taking the file and leaving the verdict to the drop. */
  Allow: 'allow',
  /** Refers to failing closed. */
  Reject: 'reject',
} as const;

export type ExtensionTokenPolicy = (typeof ExtensionTokenPolicy)[keyof typeof ExtensionTokenPolicy];
