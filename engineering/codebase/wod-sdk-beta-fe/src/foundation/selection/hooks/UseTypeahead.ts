import { onScopeDispose, toValue, watch, type MaybeRefOrGetter } from 'vue';
import { MaxTimerMs } from '../../async/Sleep';
import { Key } from '../../dom/enums/Key';
import { isComposing } from '../../dom/KeyExtensions';

/** Resolves the typeahead item pool — a static array, a ref, or a getter read lazily on each keystroke. */
export type ItemSource<T> = MaybeRefOrGetter<ReadonlyArray<T>>;

/** Configures {@link useTypeahead}. `T` is the item type the caller stores per option. */
export interface UseTypeaheadOptions<T> {
  /** Supplies the items to match against; a ref or function is re-read on every keystroke (live lists). */
  readonly items: ItemSource<T>;

  /** Extracts the comparable label from an item. Matching is case-insensitive on this string. */
  readonly getLabel: (item: T) => string;

  /** Rewrites a label and a typed character before they are compared, as to drop accents. Default as they are. */
  readonly normalize?: (text: string) => string;

  /** Reports whether an item is disabled; disabled items are skipped during matching. */
  readonly isDisabled?: (item: T) => boolean;

  /** Fires with the matched item and its index in the (live) item array when a keystroke resolves. */
  readonly onMatch: (item: T, index: number) => void;

  /** Returns the index of the currently-active item — same-letter cycling starts after it. */
  readonly getActiveIndex?: () => number;

  /** Disables the matcher when `false`; every key falls through unhandled. Defaults to `true`. */
  readonly isEnabled?: MaybeRefOrGetter<boolean>;

  /** Idle time in ms after which the typed buffer resets. Defaults to `500`. */
  readonly resetAfterMs?: MaybeRefOrGetter<number>;
}

/** The keyboard handler + manual reset returned by {@link useTypeahead}. */
export interface UseTypeaheadReturn {
  /** Feeds a keydown into the matcher. Returns `true` when consumed (caller should stop), else `false`. */
  readonly onKeydown: (event: KeyboardEvent) => boolean;

  /** Clears the typed buffer immediately (e.g. on blur / close). */
  readonly reset: () => void;
}

/** Reports whether a key event carries a single printable character (and no command modifier). */
function isPrintableKey(event: KeyboardEvent): boolean {
  if (event.ctrlKey || event.metaKey || event.altKey) return false;
  // Printable keys surface as a single char in `key`; named keys (Enter, ArrowDown…) are multi-char.
  return event.key.length === 1;
}

/** Reports whether every char in the buffer is the same letter — the "cycle" case (e.g. "aaa"). */
function isAllSameChar(buffer: string): boolean {
  return buffer.length > 0 && [...buffer].every((c) => c === buffer[0]);
}

/** Type-to-select over a list, per WAI-ARIA: buffers characters, skips disabled items, returns handled keys. */
export function useTypeahead<T>(options: UseTypeaheadOptions<T>): UseTypeaheadReturn {
  let buffer = '';
  let timer: ReturnType<typeof setTimeout> | null = null;

  const readEnabled = (): boolean => toValue(options.isEnabled ?? true);

  const comparable = (text: string): string => (options.normalize?.(text) ?? text).toLowerCase();

  function clearTimer(): void {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
  }

  function reset(): void {
    buffer = '';
    clearTimer();
  }

  /* Clears the pending reset timer on teardown (no stale fire after the scope is gone). */
  onScopeDispose(clearTimer);

  function onKeydown(event: KeyboardEvent): boolean {
    if (!readEnabled() || isComposing(event)) return false;
    if (!isPrintableKey(event)) return false;

    /* Space with no buffer goes back to the caller; while typing it is a character. */
    if (event.key === Key.Space && buffer.length === 0) return false;

    const typed = comparable(event.key);
    /* A key that compares as nothing is no letter of the match, but a typed one: Firefox would search with it. */
    if (typed === '') return true;

    const list = toValue(options.items);
    if (list.length === 0) return false;

    const nextBuffer = buffer + typed;
    buffer = nextBuffer;

    /* Restart the idle window on every accepted keystroke. */
    clearTimer();
    timer = setTimeout(
      () => {
        buffer = '';
        timer = null;
      },
      Math.min(toValue(options.resetAfterMs ?? 500), MaxTimerMs),
    );

    const labelOf = (item: T): string => comparable(options.getLabel(item));
    const disabledOf = (item: T): boolean => (options.isDisabled ? options.isDisabled(item) : false);
    const startFrom = options.getActiveIndex ? options.getActiveIndex() : -1;

    let matchIndex = -1;
    if (isAllSameChar(nextBuffer)) {
      /* Same-letter repeat → cycle to the next label starting with that letter, after the active one. */
      const char = nextBuffer[0]!;
      for (let step = 1; step <= list.length; step += 1) {
        const idx = (startFrom + step + list.length) % list.length;
        const item = list[idx]!;
        if (!disabledOf(item) && labelOf(item).startsWith(char)) {
          matchIndex = idx;
          break;
        }
      }
    } else {
      /* Scans from the current item, so a refined prefix stays put while it still matches. */
      const begin = startFrom < 0 ? 0 : startFrom;
      for (let step = 0; step < list.length; step += 1) {
        const idx = (begin + step) % list.length;
        const item = list[idx]!;
        if (!disabledOf(item) && labelOf(item).startsWith(nextBuffer)) {
          matchIndex = idx;
          break;
        }
      }
    }

    if (matchIndex >= 0) {
      options.onMatch(list[matchIndex]!, matchIndex);
      return true;
    }
    /* No match, but the character is buffered, so the key counts as handled. */
    return true;
  }

  /* `isEnabled` toggling off mid-type should not leave a stale buffer/timer armed. */
  watch(readEnabled, (nowEnabled) => {
    if (!nowEnabled) reset();
  });

  return { onKeydown, reset };
}
