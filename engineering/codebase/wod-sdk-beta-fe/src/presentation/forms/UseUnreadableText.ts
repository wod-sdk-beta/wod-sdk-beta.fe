import { onActivated, onDeactivated, ref, toValue, watch, type MaybeRefOrGetter, type Ref } from 'vue';
import type { ReportUnreadable } from '../../foundation/primitives';
import type { DraftValue } from './UseDraftValue';
import type { FieldControl } from './UseFieldControl';

/** Defines the input that may show text it refuses, and what it says of it. */
export interface UnreadableTextOptions {
  /** The control the input belongs to, whose field hears of the text. */
  readonly control: FieldControl;

  /** The input that shows the text. */
  readonly input: Readonly<Ref<HTMLInputElement | null>>;

  /** The text's state: whether it was refused, and the value held under it. */
  readonly draft: Pick<DraftValue, 'isInvalid' | 'heldText' | 'restore'>;

  /** The words of the error. */
  readonly message: MaybeRefOrGetter<string>;
}

/** Holds back the form of an input while it shows refused text, and keeps that text out of what a form sends. */
export function useUnreadableText({ control, input, draft, message }: UnreadableTextOptions): void {
  /** Whether the input is on the page, not kept aside by a `KeepAlive`. */
  const isActive = ref(true);
  onActivated(() => (isActive.value = true));
  onDeactivated(() => (isActive.value = false));

  /** Takes the latest report back. */
  let release: ReturnType<ReportUnreadable> | undefined;

  /** Puts the held value where the refused text went, among the entries of the same name. */
  function sendHeld({ formData }: FormDataEvent): void {
    const { form, name, value } = input.value!;
    const entries = formData.getAll(name);
    const controls = [...form!.elements].filter((el) => 'name' in el && el.name === name && !el.matches(':disabled'));
    const place = controls.indexOf(input.value!);
    /* A control that sends no entry, or several, puts the places out of step. */
    const at = entries[place] === value ? place : entries.indexOf(value);
    if (at < 0) return;
    entries[at] = draft.heldText;
    formData.delete(name);
    for (const entry of entries) formData.append(name, entry);
  }

  /* A field bound to another value shows that one; a row that moved takes its text along. */
  watch(
    () => control.field?.reportUnreadable,
    () => {
      if (draft.isInvalid && !release?.()) draft.restore();
    },
    { flush: 'sync' },
  );

  /* Synchronous: Enter submits in the same turn as it ends the edit. */
  watch(
    [() => draft.isInvalid && isActive.value, () => toValue(message), () => control.field?.reportUnreadable] as const,
    ([isShown, words, report], _previous, onCleanup) => {
      if (!isShown) return;
      release = report?.({ message: words, restore: draft.restore });
      const el = input.value;
      const form = el?.form;
      /* The browser already holds back text it cannot read itself. */
      const isUnchecked = el?.validity.badInput === false;
      if (isUnchecked) el?.setCustomValidity(words);
      form?.addEventListener('formdata', sendHeld);
      onCleanup(() => {
        release?.();
        if (isUnchecked) el?.setCustomValidity('');
        form?.removeEventListener('formdata', sendHeld);
      });
    },
    { flush: 'sync' },
  );
}
