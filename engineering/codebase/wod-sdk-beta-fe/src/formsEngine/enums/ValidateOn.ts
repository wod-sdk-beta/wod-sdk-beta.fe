/** Defines when a form's client validation runs. */
export const ValidateOn = {
  /** Refers to validating on each change. */
  Change: 'change',
  /** Refers to validating as a field blurs. */
  Blur: 'blur',
  /** Refers to validating at submit, then on each change after the first attempt. */
  Submit: 'submit',
} as const;

export type ValidateOn = (typeof ValidateOn)[keyof typeof ValidateOn];
