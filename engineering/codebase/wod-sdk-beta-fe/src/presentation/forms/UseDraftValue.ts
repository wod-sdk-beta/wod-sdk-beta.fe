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

  /** Whether a typed value may be committed, such as one inside the bounds. Default: every value may. */
  readonly isAllowed?: (value: T) => boolean;

  /** Compares two values; equal ones commit nothing. Default `Object.is`. */
  readonly isSame?: (left: T | null, right: T | null) => boolean;

  /** Whether the value is locked, which refuses edits and commits, and drops refused text. */
  readonly isInactive: MaybeRefOrGetter<boolean>;

  /** Reports refused text once; it stays in the field over the value held. */
  readonly onInvalid?: (text: string) => void;
}

/** Defines typed text in flight. A live-getter object: read fields off it, never destructure. */
export interface DraftValue {
  /** The text the field shows. */
  readonly text: string;

  /** The value held, as text. */
  readonly heldText: string;

  /** Whether the text on screen was refused as no value. */
  readonly isInvalid: boolean;

  /** Takes the typed text; commits nothing. */
  readonly onInput: (event: Event) => void;

  /** Ends the edit of typed text. */
  readonly onBlur: () => void;

  /** Ends the edit of typed text on Enter. */
  readonly onKeydown: (event: KeyboardEvent) => void;

  /** Commits what a native input holds, on every change it can read. */
  readonly onNativeInput: (event: Event) => void;

  /** Ends the edit of a native input, which reads itself once more. */
  readonly onNativeBlur: (event: Event) => void;

  /** Ends the edit of a native input on Enter, ahead of the form's submission. */
  readonly onNativeKeydown: (event: KeyboardEvent) => void;

  /** Lifts the refusal once the reader has cleared a native input. */
  readonly onNativeKeyup: (event: Event) => void;

  /** Drops the draft for the committed value. */
  readonly restore: () => void;

  /** Requests the original default from the value's owner. */
  readonly reset: () => void;
}

/** @internal A value in a box, so that `null` differs from none. */
interface Boxed<T> {
  readonly value: T | null;
}

/** Checks whether the keyboard is in an input. */
function isFocused(input: HTMLInputElement): boolean {
  /* Firefox commits a segment of a date on the way to the next one, where no element is the active one. */
  return (input.getRootNode() as Document | ShadowRoot).activeElement === input || input.matches(':focus-within');
}

/** Writes a native input's text; WebKit keeps the half-typed parts of a date over an empty value that is no change. */
function writeNative(input: HTMLInputElement, text: string): void {
  if (text === '' && input.validity.badInput) input.valueAsNumber = 0;
  if (input.value !== text) input.value = text;
}

/** How often a press under way is looked at, in ms. */
const PressPollMs = 16;

/** Runs once the key or the press that ended an edit has done its work, such as sending the form. */
export function afterGesture(run: () => void, delayMs = 0): void {
  setTimeout(() => {
    if (document.querySelector(':active')) afterGesture(run, PressPollMs);
    else run();
  }, delayMs);
}

/** Keeps what the reader types apart from the value its owner holds, until a blur or Enter ends the edit. */
export function useDraftValue<T>(options: DraftValueOptions<T>): DraftValue {
  const { controlled, format, parse, isAllowed = () => true, isSame = Object.is, onInvalid } = options;

  const committedText = computed(() => format(controlled.value.value));
  const text = ref(committedText.value);
  const isInvalid = ref(false);

  /** Whether the reader has typed since the last edit ended. */
  let isEditing = false;
  /** The value the latest edit last asked its owner to hold; `null` once it asked for none. */
  let wanted: Boxed<T> | null = null;
  /** The values asked for and not held since, by which a late answer is known. */
  let asked: Array<T | null> = [];
  /** Whether an owner that answers at once has yet to do so. */
  let isAsking = false;
  /** Whether the owner is known to answer at once: what it leaves unanswered, it has declined. */
  let isPrompt = false;
  /** The refused text last reported. */
  let reported: string | null = null;
  /** The native input, whose text a patch leaves alone while it reads as empty. */
  let native: HTMLInputElement | null = null;
  /** The text last typed in it, which stands for the value it reads as: `1.0` is not rewritten to `1`. */
  let spelling = '';

  /** Writes the held value into the field. */
  function show(): void {
    isEditing = false;
    isInvalid.value = false;
    const { value } = controlled.value;
    const isSpelled = value !== null && spelling !== '' && isSame(parse(spelling), value);
    text.value = isSpelled ? spelling : committedText.value;
    if (native) writeNative(native, text.value);
  }

  function restore(): void {
    wanted = null;
    asked = [];
    spelling = '';
    show();
  }

  function begin(): void {
    if (!isEditing) wanted = null;
    isEditing = true;
  }

  function ask(next: T | null): void {
    if (!Object.is(controlled.value.value, next)) asked.push(next);
    isAsking = true;
    controlled.setValue(next);
    void nextTick(() => {
      isAsking = false;
    });
  }

  function request(next: T | null): void {
    if (isSame(wanted ? wanted.value : controlled.value.value, next)) return;
    wanted = { value: next };
    ask(next);
  }

  /** Shows what the owner made of an edit that ended, unless the reader types on or the text is refused. */
  function showAnswer(): void {
    if (!isEditing && !isInvalid.value) show();
  }

  /** Ends the edit with a value, then shows what its owner made of it, unless the reader types on. */
  function settle(next: T | null): void {
    request(next);
    isEditing = false;
    isInvalid.value = false;
    if (isPrompt) void nextTick(showAnswer);
    else afterGesture(showAnswer);
  }

  /** Ends the edit with text that is no value: it stays, over the value held. */
  function refuse(refused: string): void {
    /* A native input tells no text it cannot read, so an edit of it counts as a new one. */
    const isReported = isInvalid.value && refused === reported && !(isEditing && refused === '');
    isEditing = false;
    reported = refused;
    isInvalid.value = true;
    if (!isReported) onInvalid?.(refused);
  }

  /* Follows the text, not the value: an owner that passes an equal value again changes nothing here. */
  watch(committedText, () => {
    const { value } = controlled.value;
    const at = asked.findIndex((one) => isSame(one, value));
    /* A value from elsewhere shows at once; an answer never writes into a field in use, nor over refused text. */
    if (at < 0 && !isAsking) return restore();
    isPrompt = isAsking;
    asked = at < 0 ? [] : asked.slice(at + 1);
    /* A late answer to a value the reader has since typed over. */
    if (at >= 0 && !asked.length && wanted && !isSame(wanted.value, value)) return ask(wanted.value);
    /* The answer to an earlier key may come while a form is being sent. */
    if (asked.length) afterGesture(showAnswer);
    else showAnswer();
  });

  /* A locked field takes no correction, so refused text and a half-typed native value give way. */
  watch(
    () => toValue(options.isInactive),
    (isLocked) => {
      if (isLocked && (isInvalid.value || (native && isEditing))) restore();
    },
  );

  /** Reads typed text: a value, a boxed `null` for none, or `null` for text to refuse. */
  function readTyped(typed: string): Boxed<T> | null {
    if (typed === '') return { value: null };
    const value = parse(typed);
    return value === null || !isAllowed(value) ? null : { value };
  }

  /** Reads a native input the same way; bounds and step are the browser's to check. */
  function readNative({ value: raw, validity }: HTMLInputElement): Boxed<T> | null {
    if (validity.badInput) return null;
    if (raw === '') return { value: null };
    const value = parse(raw);
    return value === null ? null : { value };
  }

  function onInput(event: Event): void {
    if (event.defaultPrevented || toValue(options.isInactive)) return;
    begin();
    text.value = (event.target as HTMLInputElement).value;
    if (isInvalid.value && readTyped(text.value.trim())) isInvalid.value = false;
  }

  function onBlur(): void {
    if (toValue(options.isInactive)) return;
    const typed = text.value.trim();
    /* The draft still shows what the model holds, so tabbing through the field changes nothing. */
    if (typed === committedText.value) return show();

    const read = readTyped(typed);
    if (!read) return refuse(text.value);
    text.value = format(read.value);
    settle(read.value);
  }

  function isEnter(event: KeyboardEvent): boolean {
    return event.key === Key.Enter && !event.defaultPrevented && !KeyExtensions.isComposing(event);
  }

  function onKeydown(event: KeyboardEvent): void {
    if (!isEnter(event)) return;
    event.preventDefault();
    onBlur();
  }

  function endNative(input: HTMLInputElement): void {
    if (toValue(options.isInactive)) return;
    native = input;
    /* A visit changes nothing, and the browser may show less than the value holds, such as microseconds. */
    if (!isEditing && !isInvalid.value && !input.validity.badInput) return;
    const read = readNative(input);
    if (read) settle(read.value);
    else refuse(input.value);
  }

  function onNativeInput(event: Event): void {
    if (event.defaultPrevented || toValue(options.isInactive)) return;
    const input = event.target as HTMLInputElement;
    native = input;
    spelling = input.value;
    text.value = spelling;
    const read = readNative(input);
    /* Firefox tells an unreadable date again on every leave, typed in or not; the blur ends that edit. */
    if (!read && !isFocused(input)) return;
    begin();
    if ((event as InputEvent).isComposing) return;
    if (read) {
      isInvalid.value = false;
      request(read.value);
    }
    /* A stepper button and an autofill edit a field the reader is not in. */
    if (!isFocused(input)) endNative(input);
  }

  function onNativeKeydown(event: KeyboardEvent): void {
    if (isEnter(event)) endNative(event.target as HTMLInputElement);
  }

  /* The browser reports no input for the last segment the reader clears: the value was empty before it. */
  function onNativeKeyup(event: Event): void {
    if (!isInvalid.value || !readNative(event.target as HTMLInputElement)) return;
    begin();
    isInvalid.value = false;
  }

  return proxyRefs({
    text,
    heldText: committedText,
    isInvalid,
    onInput,
    onBlur,
    onKeydown,
    onNativeInput,
    onNativeBlur: (event: Event) => endNative(event.target as HTMLInputElement),
    onNativeKeydown,
    onNativeKeyup,
    restore,
    reset: controlled.reset,
  });
}
