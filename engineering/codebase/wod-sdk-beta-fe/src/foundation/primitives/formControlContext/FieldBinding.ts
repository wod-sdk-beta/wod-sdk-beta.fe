/** A form field as a control sees it: live accessors, so keep the object whole; writing `value` sets the field. */
export interface FieldBinding<TValue> {
  value: TValue;
  readonly setValue: (value: TValue) => void;
  /** Marks the field touched. Bind it to the control's `@blur`; nothing calls it for you. */
  readonly onBlur: () => void;
  /** The messages to display, client first; empty while the field shows none. */
  readonly errors: ReadonlyArray<string>;
  readonly isDirty: boolean;
  readonly isTouched: boolean;
  /** The form's `isDisabled` option; a `Field` bound to this field locks its control while it holds. */
  readonly isDisabled: boolean;
}
