// Binds chords to `window` or an element, skipping typing fields except for Ctrl and Meta chords.

import { computed, toValue, watchPostEffect, type MaybeRefOrGetter } from 'vue';

import { ButtonType } from '../../dom/enums/ButtonType';
import { DomEvent } from '../../dom/enums/DomEvent';
import { isComposing } from '../../dom/KeyExtensions';
import { matchesChord, parseChord, type Chord, type ChordPlatformOptions } from '../Chord';

/** The input types that take no typed text, so bare-key shortcuts stay live on them. */
const NonTextInputTypes: ReadonlySet<string> = new Set([
  ButtonType.Button,
  ButtonType.Submit,
  ButtonType.Reset,
  'checkbox',
  'radio',
]);

/** Tunes how a hotkey binding listens. */
export interface HotkeyOptions extends ChordPlatformOptions {
  /** Whether the binding is active. Defaults to `true`. */
  readonly isEnabled?: MaybeRefOrGetter<boolean>;

  /** Whether a match calls `event.preventDefault()`. Defaults to `true`. */
  readonly preventDefault?: MaybeRefOrGetter<boolean>;

  /** Whether typing fields are skipped, true by default; a Ctrl or Meta chord still fires there. */
  readonly ignoreInputs?: MaybeRefOrGetter<boolean>;

  /** The element to bind to; defaults to `window`. Pass a template ref to scope the shortcut to a subtree. */
  readonly target?: MaybeRefOrGetter<HTMLElement | null | undefined>;

  /** Which key phase to listen on. Defaults to `keydown`. */
  readonly eventType?: typeof DomEvent.KeyDown | typeof DomEvent.KeyUp;
}

/** Reports whether an event target is an editable field where bare-key shortcuts should be suppressed. */
function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  if (tag === 'TEXTAREA' || tag === 'SELECT') return true;
  return tag === 'INPUT' && !NonTextInputTypes.has((target as HTMLInputElement).type);
}

/** Whether a chord may fire while a field is focused — Ctrl/Meta combos are allowed through, bare keys are not. */
function firesInEditable(chord: Chord): boolean {
  return chord.ctrl || chord.meta;
}

/** Resolves the node a binding attaches to — the scoped element when `target` is given, else `window`. */
function resolveElement(options: HotkeyOptions | undefined): Window | HTMLElement | null {
  if (options?.target !== undefined) return toValue(options.target) ?? null;
  return typeof window === 'undefined' ? null : window;
}

/** One chord a binding listens for, with its handler read when the chord matches. */
interface ChordBinding {
  readonly chord: Chord;
  /** `undefined` leaves the key press alone. */
  readonly handler: () => ((event: KeyboardEvent) => void) | undefined;
}

/** Listens on the target and runs the first chord that matches; re-attaches only when the target changes. */
function bindChords(options: HotkeyOptions | undefined, bindings: () => ReadonlyArray<ChordBinding>): void {
  const target = computed(() => resolveElement(options));

  watchPostEffect((onCleanup) => {
    const element = target.value;
    if (element === null) return;

    const eventType = options?.eventType ?? DomEvent.KeyDown;

    function onKey(event: KeyboardEvent): void {
      if (isComposing(event) || toValue(options?.isEnabled ?? true) === false) return;

      const ignoreInputs = toValue(options?.ignoreInputs ?? true);
      const inEditable = ignoreInputs && isEditableTarget(event.target);

      for (const { chord, handler } of bindings()) {
        if (!matchesChord(event, chord)) continue;
        if (inEditable && !firesInEditable(chord)) return; // suppressed in a typing context
        const run = handler();
        if (run === undefined) return;
        if (toValue(options?.preventDefault ?? true) === true) event.preventDefault();
        run(event);
        return;
      }
    }

    element.addEventListener(eventType, onKey as EventListener);
    onCleanup(() => element.removeEventListener(eventType, onKey as EventListener));
  });
}

/** Binds one or more chords to one handler; the handler and options are read at event time. */
export function useHotkeys(
  chords: MaybeRefOrGetter<string | ReadonlyArray<string>>,
  handler: (event: KeyboardEvent) => void,
  options?: HotkeyOptions,
): void {
  const isApple = options?.isApplePlatform;

  const parsed = computed<Array<ChordBinding>>(() => {
    const resolved = toValue(chords);
    const list = typeof resolved === 'string' ? [resolved] : resolved;
    return list.map((chord) => ({ chord: parseChord(chord, { isApplePlatform: isApple }), handler: () => handler }));
  });

  bindChords(options, () => parsed.value);
}

/** The per-chord handler a keymap holds; a falsy entry is a row the caller has disabled. */
export type HotkeyMapHandler = ((event: KeyboardEvent) => void) | false | null | undefined;

/** Binds a map of chord to handler, skipping entries without a handler. */
export function useHotkeyMap(
  map: MaybeRefOrGetter<Readonly<Record<string, HotkeyMapHandler>>>,
  options?: HotkeyOptions,
): void {
  const isApple = options?.isApplePlatform;

  const parsed = computed<Array<ChordBinding>>(() => {
    const resolved = toValue(map);
    return Object.keys(resolved)
      .filter((key) => typeof resolved[key] === 'function')
      .sort()
      .map((key) => ({
        chord: parseChord(key, { isApplePlatform: isApple }),
        handler: () => {
          const run = toValue(map)[key];
          return typeof run === 'function' ? run : undefined;
        },
      }));
  });

  bindChords(options, () => parsed.value);
}
