import { toValue, watch, type MaybeRefOrGetter } from 'vue';

import type { AppForm } from './AppForm';

/** Options for `useFormDialogSession`. */
export interface FormDialogSessionOptions<TValues extends object> {
  /** Whether the dialog is open — usually `() => props.open`. */
  readonly open: MaybeRefOrGetter<boolean>;

  /** The values each session starts from, read as the dialog opens — e.g. `() => toForm(props.product)`. */
  readonly initialValues: () => TValues;

  /** Runs as each session starts, after the reset — clear view-local state such as an error banner. */
  readonly onOpen?: () => void;
}

/** Resets the form each time a dialog opens, after the parent's props land, and drops older work. */
export function useFormDialogSession<TValues extends object>(
  form: Pick<AppForm<TValues>, 'invalidateSession'>,
  options: FormDialogSessionOptions<TValues>,
): void {
  watch(
    () => toValue(options.open),
    (open) => {
      if (!open) return;
      form.invalidateSession(options.initialValues());
      options.onOpen?.();
    },
    { immediate: true },
  );
}
