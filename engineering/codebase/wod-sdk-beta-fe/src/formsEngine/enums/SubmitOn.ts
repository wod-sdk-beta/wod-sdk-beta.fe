/** Defines what triggers a form's submit. */
export const SubmitOn = {
  /** Refers to submitting after each change, debounced by `submitDebounceMs`. */
  Change: 'change',
  /** Refers to submitting as a field blurs. */
  Blur: 'blur',
  /** Refers to submitting only through `handleSubmit` and the form's submit event. */
  Manual: 'manual',
} as const;

export type SubmitOn = (typeof SubmitOn)[keyof typeof SubmitOn];
