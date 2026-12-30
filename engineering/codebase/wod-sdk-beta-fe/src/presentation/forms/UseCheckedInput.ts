import { nextTick, useTemplateRef } from 'vue';
import { useControlled } from '../../foundation/state';
import type { FieldControl } from './UseFieldControl';
import { useNativeFormReset } from './UseNativeFormReset';

/** Defines the props {@link useCheckedInput} reads; both need an `undefined` default. */
export interface CheckedInputProps {
  readonly modelValue?: boolean;
  readonly defaultValue?: boolean;
}

/** Defines how a drawn checkbox, radio or switch is set up. */
export interface CheckedInputOptions {
  readonly control: FieldControl;
  /** Fires with the state the reader or a form reset asks for. */
  readonly onChange: (isChecked: boolean) => void;
  /** Puts back what else the browser moved, beside the checked state. */
  readonly onSettle?: (input: HTMLInputElement) => void;
}

/** Wires the native input under a drawn checkbox, radio or switch; the template names it `ref="input"`. */
export function useCheckedInput(props: CheckedInputProps, options: CheckedInputOptions) {
  const input = useTemplateRef<HTMLInputElement>('input');

  const controlled = useControlled<boolean>({
    controlled: () => props.modelValue,
    default: () => props.defaultValue ?? false,
    onChange: options.onChange,
  });

  /** Puts the input back on the model, which the browser moves it off before the owner answers. */
  function settle(): void {
    const node = input.value;
    if (!node) return;
    node.checked = controlled.value.value;
    options.onSettle?.(node);
  }

  useNativeFormReset(input, controlled.reset, settle);

  /** Commits the input's state, or puts it back when it may not change. */
  function onChange(event: Event): void {
    if (event.defaultPrevented || options.control.isInactive) {
      settle();
      return;
    }
    controlled.setValue((event.target as HTMLInputElement).checked);
    /* Vue skips a binding that did not change, so a change the owner declines is undone here. */
    void nextTick(settle);
  }

  /** Refuses the press of a read-only input, which has no native lock. */
  function onClick(event: MouseEvent): void {
    if (options.control.isReadOnly) event.preventDefault();
  }

  return { input, controlled, isChecked: controlled.value, settle, onChange, onClick };
}
