import { onScopeDispose, shallowRef, toValue, type MaybeRefOrGetter, type ShallowRef } from 'vue';
import { MaxTimerMs } from '../../async/Sleep';
import { ClipboardFailureCode } from '../ClipboardFailureCode';
import { copyText } from '../CopyText';
import type { ClipboardWriteResult } from '../ClipboardResult';

/** How long the flags of a copy are held by default (ms). */
const DefaultResetAfterMs = 2000;

/** Defines the options of `useClipboard`. */
export interface UseClipboardOptions {
  /** Milliseconds before `isCopied` and `error` clear; 2000 by default, 0 keeps them until `reset`. */
  readonly resetAfterMs?: MaybeRefOrGetter<number>;

  /** Retries through `document.execCommand` when the Clipboard API is missing or refuses; defaults to true. */
  readonly canUseLegacyCopy?: boolean;
}

/** Defines what `useClipboard` returns. */
export interface ClipboardControls {
  /** True for `resetAfterMs` after a successful copy. */
  readonly isCopied: Readonly<ShallowRef<boolean>>;

  /** The last failed copy's error, held for the `resetAfterMs` window or until the next copy or `reset`. */
  readonly error: Readonly<ShallowRef<Error | null>>;

  /** Writes text and returns the result; pass the triggering element as `anchor` for the legacy path. */
  readonly copy: (text: string, anchor?: Element | null) => Promise<ClipboardWriteResult>;

  /** Clears `isCopied` and `error` at once. */
  readonly reset: () => void;
}

/** Copies text with transient `isCopied` and `error` flags for post-action UI. */
export function useClipboard({
  resetAfterMs = DefaultResetAfterMs,
  canUseLegacyCopy = true,
}: UseClipboardOptions = {}): ClipboardControls {
  const isCopied = shallowRef(false);
  const error = shallowRef<Error | null>(null);
  let timeout: ReturnType<typeof setTimeout> | null = null;
  let generation = 0;
  let disposed = false;

  const reset = (): void => {
    generation++;
    if (timeout) clearTimeout(timeout);
    timeout = null;
    isCopied.value = false;
    error.value = null;
  };

  /** Clears the state once the window passes; a window of 0 holds it. */
  const settleAfter = (window: number): void => {
    if (window <= 0) return;
    if (timeout) clearTimeout(timeout);
    timeout = setTimeout(
      () => {
        timeout = null;
        isCopied.value = false;
        error.value = null;
      },
      Math.min(window, MaxTimerMs),
    );
  };

  const copy = async (text: string, anchor?: Element | null): Promise<ClipboardWriteResult> => {
    const operation = ++generation;
    if (timeout) clearTimeout(timeout);
    timeout = null;
    const result = await copyText(text, { canUseLegacyCopy, anchor });
    if (disposed || operation !== generation) return result;
    if (result.ok) {
      error.value = null;
      isCopied.value = true;
    } else {
      isCopied.value = false;
      error.value =
        result.failure.code === ClipboardFailureCode.Unsupported
          ? new Error('Clipboard is unavailable.')
          : result.failure.error;
    }
    settleAfter(toValue(resetAfterMs));
    return result;
  };

  onScopeDispose(() => {
    disposed = true;
    if (timeout) clearTimeout(timeout);
  });

  return { isCopied, error, copy, reset };
}
