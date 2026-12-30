import type { InputHTMLAttributes, TextareaHTMLAttributes } from 'vue';
import type { NativeControlListeners, NativeElementAttributes } from './NativeElementAttributes';

/** The native flags a control takes as `isDisabled`, `isReadOnly` and `isRequired`. */
type FlagAttribute = 'disabled' | 'readonly' | 'required';

/** The names every component takes already, untyped, so a fallthrough type does not narrow them. */
type StyleAttribute = 'class' | 'style';

/** Type-only native fallthrough; model value, fixed type, visual size and state flags remain component-owned. */
export type NativeInputAttributes<TOwned extends keyof InputHTMLAttributes = never> = Omit<
  InputHTMLAttributes,
  'size' | 'value' | 'defaultValue' | 'checked' | 'type' | 'autocomplete' | FlagAttribute | StyleAttribute | TOwned
> & {
  /** Native autocomplete token string. Kept extensible rather than expanding the platform token cross-product. */
  autocomplete?: string;
};

/** Type-only textarea fallthrough; canonical model values and state flags remain component-owned. */
export type NativeTextareaAttributes = Omit<
  TextareaHTMLAttributes,
  'value' | 'defaultValue' | FlagAttribute | StyleAttribute
>;

/** A checkbox's or radio's fallthrough: what it submits; `type`, `checked` and the state flags stay component-owned. */
export interface NativeChoiceAttributes
  extends
    NativeElementAttributes,
    NativeControlListeners,
    Pick<InputHTMLAttributes, 'autofocus' | 'form' | 'name' | 'value'> {}

/** A file input's fallthrough: what it takes and submits; `type` and the state flags stay component-owned. */
export interface NativeFileAttributes
  extends
    NativeElementAttributes,
    NativeControlListeners,
    Pick<InputHTMLAttributes, 'accept' | 'autofocus' | 'capture' | 'form' | 'multiple' | 'name'> {}

/** A composite control's fallthrough: the attributes of the element that takes them, and its hidden inputs' `form`. */
export interface NativeHostAttributes extends NativeElementAttributes, NativeControlListeners {
  /** The id of the form the value submits with, for a control that stands outside it. */
  form?: string;
}
