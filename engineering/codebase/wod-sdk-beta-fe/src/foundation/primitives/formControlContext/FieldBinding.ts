/**
 * One form field as a control and its chrome see it: the value to bind, the blur that marks it touched, the messages
 * to show and the form's lock. An engine's binding is a live-getter object: bind to it, never destructure it.
 * `value` is writable, so `v-model="field.value"` writes through `setValue`.
 */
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
