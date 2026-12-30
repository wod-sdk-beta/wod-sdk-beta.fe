/** Defines why a configuration key failed. */
export const ConfigIssueReason = {
  /** Refers to a required key with no value. */
  Missing: 'missing',
  /** Refers to a value or a default the field rejects. */
  Invalid: 'invalid',
} as const;

export type ConfigIssueReason = (typeof ConfigIssueReason)[keyof typeof ConfigIssueReason];
