import { inject, toValue, watch, type InjectionKey, type MaybeRefOrGetter } from 'vue';
import type { ReportUnreadable } from './FieldBinding';

/** Defines the parts that name or describe a form control. */
export const FormControlChromeKind = {
  /** Refers to the part that names the control through `aria-labelledby`. */
  Label: 'label',
  /** Refers to the part that describes the control through `aria-describedby`. */
  Helper: 'helper',
  /** Refers to the validation failure, which describes the control and wins over the helper. */
  Error: 'error',
} as const;

export type FormControlChromeKind = (typeof FormControlChromeKind)[keyof typeof FormControlChromeKind];

/** Defines what a form control provider shares with the control and its chrome. */
export interface FormControlContextValue {
  readonly id: string;
  readonly labelId: string;
  readonly helperId: string;
  readonly errorId: string;
  /** `labelId` while a label is mounted, else `undefined`; name a widget by this, never by `labelId`. */
  readonly labelledBy?: string;
  /** The ids of the mounted helper and error, space-joined, else `undefined`; wire it verbatim. */
  readonly describedBy?: string;
  /** The field's messages, client ones first; `undefined` outside a bound field. */
  readonly errors?: ReadonlyArray<string>;
  readonly isInvalid: boolean;
  readonly isDisabled: boolean;
  readonly isRequired: boolean;
  readonly isReadOnly: boolean;
  /** Registers a chrome node (label/helper/error); returns the unregister. Called by {@link useFormControlChrome}. */
  readonly registerChrome: (kind: FormControlChromeKind) => () => void;
  /** Tells the bound form field of text the control cannot read; `undefined` outside a bound field. */
  readonly reportUnreadable?: ReportUnreadable;
}

/** Identifies the form-control context. */
export const FormControlKey: InjectionKey<FormControlContextValue> = Symbol('wod.formControl');

/** Reads the surrounding form control, `null` without one; its fields are live getters. */
export function useFormControl(): FormControlContextValue | null {
  return inject(FormControlKey, null);
}

/**
 * Registers a label, helper or error with the form control while `isRendered`, after the DOM updates.
 * @remarks Pass `false` when the part renders nothing or carries its own `id`.
 */
export function useFormControlChrome(kind: FormControlChromeKind, isRendered: MaybeRefOrGetter<boolean>): void {
  const context = useFormControl();
  watch(
    () => toValue(isRendered),
    (isRenderedNow, _previous, onCleanup) => {
      if (!isRenderedNow || !context) return;
      onCleanup(context.registerChrome(kind));
    },
    { immediate: true, flush: 'post' },
  );
}
