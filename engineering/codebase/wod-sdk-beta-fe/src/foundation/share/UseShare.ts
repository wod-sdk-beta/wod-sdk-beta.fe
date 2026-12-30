import {
  computed,
  onScopeDispose,
  shallowRef,
  toValue,
  type ComputedRef,
  type MaybeRefOrGetter,
  type ShallowRef,
} from 'vue';

import { share, type ShareSendResult } from './Share';
import type { ShareData } from './ShareData';
import { ShareOutcome } from './ShareOutcome';
import { shareOrCopy, type ShareOrCopyOptions, type ShareSendOrCopyResult } from './ShareOrCopy';

/** Defines where a `useShare` instance sits in its cycle. */
export const ShareState = {
  /** Refers to nothing in flight. */
  Idle: 'idle',

  /** Refers to an open share sheet or a copy in progress. */
  Sharing: 'sharing',
} as const;

export type ShareState = (typeof ShareState)[keyof typeof ShareState];

/** Defines what `useShare` returns. */
export interface ShareControls {
  /** `sharing` while an attempt is in flight, else `idle`. */
  readonly state: Readonly<ShallowRef<ShareState>>;

  /** Whether an attempt is in flight, for a button's disabled or spinner state. */
  readonly isSharing: ComputedRef<boolean>;

  /** The most recent outcome; `null` before the first attempt and after `reset`. */
  readonly result: Readonly<ShallowRef<ShareSendResult | ShareSendOrCopyResult | null>>;

  /** Whether the last attempt ended in a copy, the cue for a "Link copied" notice. */
  readonly isCopied: ComputedRef<boolean>;

  /** Opens the native sheet with no fallback; never rejects. */
  readonly share: (data: ShareData) => Promise<ShareSendResult>;

  /** Opens the native sheet, copying instead where unsupported; never rejects. */
  readonly shareOrCopy: (data: ShareData) => Promise<ShareSendOrCopyResult>;

  /** Clears `result` and returns `state` to `idle`. */
  readonly reset: () => void;
}

/**
 * Tracks share attempts as state plus last result; never rejects.
 *
 * @param options Passed to `share` and `shareOrCopy`, read at call time.
 */
export function useShare(options?: MaybeRefOrGetter<ShareOrCopyOptions | undefined>): ShareControls {
  const state = shallowRef<ShareState>(ShareState.Idle);
  const result = shallowRef<ShareSendResult | ShareSendOrCopyResult | null>(null);
  let latest = 0;
  let disposed = false;
  const pending = new Set<number>();
  onScopeDispose(() => {
    disposed = true;
    pending.clear();
  });

  /** Runs one attempt, bracketing it with the pending flag and recording the outcome. */
  async function run<TResult extends ShareSendResult | ShareSendOrCopyResult>(
    attempt: () => Promise<TResult>,
  ): Promise<TResult> {
    const operation = ++latest;
    pending.add(operation);
    if (!disposed) state.value = ShareState.Sharing;
    try {
      const outcome = await attempt();
      if (!disposed && operation === latest) result.value = outcome;
      return outcome;
    } finally {
      pending.delete(operation);
      if (!disposed) state.value = pending.size > 0 ? ShareState.Sharing : ShareState.Idle;
    }
  }

  const runShare = (data: ShareData): Promise<ShareSendResult> => run(() => share(data, toValue(options)));

  const runShareOrCopy = (data: ShareData): Promise<ShareSendOrCopyResult> =>
    run(() => shareOrCopy(data, toValue(options)));

  const reset = (): void => {
    latest++;
    pending.clear();
    state.value = ShareState.Idle;
    result.value = null;
  };

  return {
    state,
    isSharing: computed(() => state.value === ShareState.Sharing),
    result,
    isCopied: computed(() => result.value?.ok === true && result.value.value === ShareOutcome.Copied),
    share: runShare,
    shareOrCopy: runShareOrCopy,
    reset,
  };
}
