/** Defines the `<button type="">` attribute value. */
export const ButtonType = {
  /** Refers to a non-submitting button. */
  Button: 'button',
  /** Refers to a form-submitting button. */
  Submit: 'submit',
  /** Refers to a form-resetting button. */
  Reset: 'reset',
} as const;

export type ButtonType = (typeof ButtonType)[keyof typeof ButtonType];
