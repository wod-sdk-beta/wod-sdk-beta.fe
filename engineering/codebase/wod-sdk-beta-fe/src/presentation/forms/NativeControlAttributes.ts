import type { InputHTMLAttributes, TextareaHTMLAttributes } from 'vue';

/** The native flags a control takes as `isDisabled`, `isReadOnly` and `isRequired`. */
type FlagAttribute = 'disabled' | 'readonly' | 'required';

/** Type-only native fallthrough; model value, fixed type, visual size and state flags remain component-owned. */
export type NativeInputAttributes<TOwned extends keyof InputHTMLAttributes = never> = Omit<
  InputHTMLAttributes,
  'size' | 'value' | 'defaultValue' | 'checked' | 'type' | 'autocomplete' | FlagAttribute | TOwned
> & {
  /** Native autocomplete token string. Kept extensible rather than expanding the platform token cross-product. */
  autocomplete?: string;
};

/** Type-only textarea fallthrough; canonical model values and state flags remain component-owned. */
export type NativeTextareaAttributes = Omit<TextareaHTMLAttributes, 'value' | 'defaultValue' | FlagAttribute>;
