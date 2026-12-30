/** Defines how a group shows a new arrival. */
export const ToastGroupMotion = {
  /** Refers to a preview that passes over the stack and merges into its group. */
  Card: 'card',
  /** Refers to an in-place update whose count briefly glows. */
  Highlight: 'highlight',
} as const;

export type ToastGroupMotion = (typeof ToastGroupMotion)[keyof typeof ToastGroupMotion];
