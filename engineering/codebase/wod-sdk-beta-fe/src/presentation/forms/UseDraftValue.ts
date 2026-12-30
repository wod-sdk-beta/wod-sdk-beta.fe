import { computed, nextTick, proxyRefs, ref, toValue, watch, type MaybeRefOrGetter } from 'vue';
import { Key, KeyExtensions } from '../../foundation/dom';
import type { ControlledValue } from '../../foundation/state';

/** Defines how typed text turns into a value and back. */
export interface DraftValueOptions<T> {
  /** The committed value the draft edits. */
  readonly controlled: ControlledValue<T | null>;

  /** Writes a value as the field shows it; `null` as an empty string. */
  readonly format: (value: T | null) => string;

  /** Reads a value out of the text, or `null` when the text is not one. */
  readonly parse: (text: string) => T | null;

  /** Whether a parsed value may be committed, such as one inside the bounds. Default: every value may. */
  readonly isAllowed?: (value: T) => boolean;

  /** Compares two values; equal ones commit nothing. Default `Object.is`. */
  readonly isSame?: (left: T | null, right: T | null) => boolean;

  /** Whether the value is locked, which refuses edits and commits. */
  readonly isInactive: MaybeRefOrGetter<boolean>;

  /** Reports text that is not an allowed value; it stays in the field for the reader to fix. */
  readonly onInvalid: (text: string) => void;
}

/** Defines typed text in flight. A live-getter object: read fields off it, never destructure. */
export interface DraftValue {
  /** The text the field shows. */
  readonly text: string;

  /** Whether the last commit refused the text. */
  readonly isInvalid: boolean;

  /** Takes the typed text; commits nothing. */
  readonly onInput: (event: Event) => void;

  /** Commits the text. */
  readonly onBlur: () => void;

  /** Commits the text on Enter. */
  readonly onKeydown: (event: KeyboardEvent) => void;

  /** Commits what a native date or time input holds, on every change it makes. */
  readonly onNativeInput: (event: Event) => void;

  /** Drops the draft for the committed value. */
  readonly restore: () => void;

  /** Requests the original default from the value's owner. */
  readonly reset: () => void;
}

/** Keeps typed text apart from the committed value until a blur or Enter commits it. */
export function useDraftValue<T>(options: DraftValueOptions<T>): DraftValue {
  const { controlled, format, parse, isAllowed = () => true, isSame = Object.is, onInvalid } = options;

  const committedText = computed(() => format(controlled.value.value));
  const text = ref(committedText.value);
  const isInvalid = ref(false);

  function restore(): void {
    text.value = committedText.value;
    isInvalid.value = false;
  }

  /* Follows the text, not the value: an owner that passes an equal value again keeps the draft being typed. */
  watch(committedText, restore);

  function commit(): void {
    if (toValue(options.isInactive)) return;
    const typed = text.value.trim();
    /* The draft still shows what the model holds, so tabbing through the field changes nothing. */
    if (typed === committedText.value) return restore();

    const next = typed === '' ? null : parse(typed);
    if (typed !== '' && (next === null || !isAllowed(next))) {
      isInvalid.value = true;
      onInvalid(text.value);
      return;
    }
    isInvalid.value = false;
    if (!isSame(controlled.value.value, next)) controlled.setValue(next);
    const accepted = format(next);
    text.value = accepted;
    /* An owner may decline the change: the field then shows what the model still holds, unless typing went on. */
    void nextTick(() => {
      if (text.value === accepted) restore();
    });
  }

  function onInput(event: Event): void {
    if (event.defaultPrevented || toValue(options.isInactive)) return;
    isInvalid.value = false;
    text.value = (event.target as HTMLInputElement).value;
  }

  function onKeydown(event: KeyboardEvent): void {
    if (KeyExtensions.isComposing(event) || event.defaultPrevented || event.key !== Key.Enter) return;
    event.preventDefault();
    commit();
  }

  function onNativeInput(event: Event): void {
    if (event.defaultPrevented || toValue(options.isInactive)) return;
    const input = event.target as HTMLInputElement;
    /* `badInput` is a half-typed value, left to the reader; bounds and step are validation's business. */
    if (input.validity.badInput) return;
    const next = parse(input.value);
    if (isSame(controlled.value.value, next)) return;
    controlled.setValue(next);
    /* An owner may decline the change; the unchanged text renders no patch, so the input is put back by hand. */
    void nextTick(() => {
      if (input.value !== text.value) input.value = text.value;
    });
  }

  return proxyRefs({
    text,
    isInvalid,
    onInput,
    onBlur: commit,
    onKeydown,
    onNativeInput,
    restore,
    reset: controlled.reset,
  });
}
