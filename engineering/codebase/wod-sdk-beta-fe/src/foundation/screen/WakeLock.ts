import { DocumentVisibility } from '../dom/enums/DocumentVisibility';
import { DomEvent } from '../dom/enums/DomEvent';
import { DomExceptionName } from '../dom/enums/DomExceptionName';
import { toError } from '../errors';
import { readMember } from '../errors/ErrorLike';

import { getDocument, getNavigator, isFunction } from './ScreenEnvironment';
import { ScreenFailureCode } from './enums/ScreenFailureCode';
import { ScreenStatus, type ScreenFailure, type ScreenRequestResult } from './ScreenOutcome';

/** Defines a kind of wake lock. */
export const WakeLockKind = {
  /** Refers to keeping the display on and undimmed, the one kind browsers implement. */
  Screen: 'screen',
} as const;

export type WakeLockKind = (typeof WakeLockKind)[keyof typeof WakeLockKind];

/** `navigator.wakeLock.request`, as the platform exposes it. */
type WakeLockRequest = (this: unknown, type: string) => Promise<unknown>;

/** `WakeLockSentinel.release`, as the platform exposes it. */
type WakeLockRelease = (this: unknown) => Promise<void>;

/** Defines a held wake lock over the platform's `WakeLockSentinel`. */
export interface WakeLockHandle {
  /** The kind of lock held. */
  readonly type: WakeLockKind;

  /** Read live: the platform releases the lock by itself when the page is hidden. */
  readonly isReleased: boolean;

  /** Releases the lock. Safe to call twice, and on an already-released lock. Never throws. */
  readonly release: () => Promise<void>;

  /** Subscribes to platform release, including battery/visibility revocation. */
  readonly subscribeRelease: (listener: () => void) => () => void;
}

/** Defines where a wake-lock hold stands: idle before its first request settles, then the last outcome. */
export const WakeLockStatus = {
  /** Refers to a hold whose first request has not settled. */
  Idle: 'idle',
  ...ScreenStatus,
} as const;

export type WakeLockStatus = (typeof WakeLockStatus)[keyof typeof WakeLockStatus];

/** Defines the observable state of a wake-lock hold. */
export interface WakeLockState {
  /** Whether a lock is held right now. Drops to `false` when the page is hidden, back to `true` on return. */
  readonly isHeld: boolean;

  /** The status of the most recent request, or `idle` before the first one settles. */
  readonly status: WakeLockStatus;

  /** The error from the most recent non-`ok` request, or `null`. Always `null` for `unsupported`. */
  readonly error: Error | null;
}

/** Tunes a {@link holdWakeLock}. */
export interface WakeLockHoldOptions {
  /** The kind of lock to hold. Defaults to `screen`, the only kind implemented. */
  readonly type?: WakeLockKind;

  /** Called on every state transition — the seam `useWakeLock` renders from. A throw from it is swallowed. */
  readonly onChange?: (state: WakeLockState) => void;
}

/** A wake lock held across visibility changes until released. */
export interface WakeLockHold {
  /** The current state. Re-read it after an `onChange`; it is not reactive on its own. */
  readonly state: WakeLockState;

  /** Stops re-acquiring, unsubscribes, and releases any held lock. Idempotent. */
  readonly release: () => void;
}

/** The state before any request settles; one stable object, so resetting to it wakes no watcher. */
export const IdleWakeLockState: WakeLockState = { isHeld: false, status: WakeLockStatus.Idle, error: null };

/** Sorts a rejected request into a failure code. */
function classifyWakeLockRejection(cause: unknown): ScreenFailure {
  const error = toError(cause);

  if (error.name === DomExceptionName.NotAllowed) return { code: ScreenFailureCode.Denied, error };

  return { code: ScreenFailureCode.Failed, error };
}

/** Wraps a platform sentinel so `release` cannot throw and `isReleased` stays live. */
function toWakeLockHandle(sentinel: unknown, type: WakeLockKind): WakeLockHandle {
  return {
    type,

    get isReleased(): boolean {
      return readMember(sentinel, 'released') === true;
    },

    subscribeRelease: (listener) => {
      const add = readMember(sentinel, 'addEventListener');
      const remove = readMember(sentinel, 'removeEventListener');
      if (typeof add !== 'function' || typeof remove !== 'function') return () => {};
      try {
        add.call(sentinel, 'release', listener);
      } catch {
        return () => {};
      }
      return () => {
        try {
          remove.call(sentinel, 'release', listener);
        } catch {
          /* Released platform handle. */
        }
      };
    },
    release: async (): Promise<void> => {
      const release = readMember(sentinel, 'release') as WakeLockRelease | undefined;
      if (!isFunction(release) || release === undefined) return;

      try {
        await release.call(sentinel);
      } catch {
        // Already released, or detached with the document: the lock is gone either way.
      }
    },
  };
}

/**
 * Requests one wake lock; never rejects, and a hidden document is refused as `denied`.
 *
 * @param type The kind of lock.
 * @remarks The platform releases it when the page is hidden and does not restore it; `holdWakeLock` does.
 */
export async function requestWakeLock(
  type: WakeLockKind = WakeLockKind.Screen,
): Promise<ScreenRequestResult<WakeLockHandle>> {
  const nav = getNavigator();
  if (nav === undefined) return { ok: false, failure: { code: ScreenFailureCode.Unsupported } };

  const wakeLock = readMember(nav, 'wakeLock');
  const request = readMember(wakeLock, 'request') as WakeLockRequest | undefined;
  if (!isFunction(request) || request === undefined)
    return { ok: false, failure: { code: ScreenFailureCode.Unsupported } };

  try {
    const sentinel = await request.call(wakeLock, type);
    return { ok: true, value: toWakeLockHandle(sentinel, type) };
  } catch (error) {
    return { ok: false, failure: classifyWakeLockRejection(error) };
  }
}

/**
 * Holds a wake lock and takes it again each time the page returns to visible; `release` ends the hold.
 *
 * @param options The lock kind and the state-change callback.
 */
export function holdWakeLock(options?: WakeLockHoldOptions): WakeLockHold {
  const type = options?.type ?? WakeLockKind.Screen;

  let state: WakeLockState = IdleWakeLockState;
  let handle: WakeLockHandle | null = null;
  let disposed = false;
  let acquiring = false;
  let isAskedAgain = false;
  let unsubscribeRelease: (() => void) | undefined;
  const isHidden = (): boolean => readMember(getDocument(), 'visibilityState') === DocumentVisibility.Hidden;

  const publish = (next: WakeLockState): void => {
    state = next;

    const onChange = options?.onChange;
    if (onChange === undefined) return;

    try {
      onChange(next);
    } catch {
      // The consumer's listener failed; the hold keeps its lock.
    }
  };

  const acquire = async (): Promise<void> => {
    if (disposed || isHidden()) return;
    if (acquiring) {
      // The page came back while a request made before it hid is in flight; that one may be refused.
      isAskedAgain = true;
      return;
    }
    // A live lock: a `visible` to `visible` notification must not stack a second one.
    if (handle !== null && !handle.isReleased) return;

    acquiring = true;
    try {
      const result = await requestWakeLock(type);

      if (disposed || isHidden()) {
        // Released or hidden while the request was in flight: the lock would outlive its hold.
        if (result.ok) void result.value.release();
        return;
      }

      if (result.ok) {
        handle = result.value;
        const current = handle;
        unsubscribeRelease?.();
        unsubscribeRelease = current.subscribeRelease(() => {
          if (disposed || handle !== current) return;
          handle = null;
          unsubscribeRelease?.();
          unsubscribeRelease = undefined;
          publish({ isHeld: false, status: WakeLockStatus.Ok, error: null });
        });
        publish({ isHeld: !current.isReleased, status: WakeLockStatus.Ok, error: null });
        return;
      }

      handle = null;
      publish({
        isHeld: false,
        status: result.failure.code,
        error: result.failure.code === ScreenFailureCode.Unsupported ? null : result.failure.error,
      });
    } finally {
      acquiring = false;
      if (isAskedAgain) {
        isAskedAgain = false;
        void acquire();
      }
    }
  };

  const onVisibilityChange = (): void => {
    if (disposed) return;

    const doc = getDocument();
    if (doc === undefined) return;

    if (readMember(doc, 'visibilityState') === DocumentVisibility.Visible) {
      void acquire();
      return;
    }

    // Hidden: the platform took the lock back silently, so drop the handle and report the loss.
    const hiddenHandle = handle;
    handle = null;
    unsubscribeRelease?.();
    unsubscribeRelease = undefined;
    if (hiddenHandle) void hiddenHandle.release();
    if (state.isHeld) publish({ isHeld: false, status: state.status, error: state.error });
  };

  const doc = getDocument();
  const listening = doc !== undefined && isFunction(readMember(doc, 'addEventListener'));
  if (listening && doc !== undefined) doc.addEventListener(DomEvent.VisibilityChange, onVisibilityChange);

  void acquire();

  return {
    get state(): WakeLockState {
      return state;
    },

    release: (): void => {
      if (disposed) return;
      disposed = true;

      if (listening && doc !== undefined) doc.removeEventListener(DomEvent.VisibilityChange, onVisibilityChange);

      const current = handle;
      handle = null;
      unsubscribeRelease?.();
      unsubscribeRelease = undefined;
      if (current !== null) void current.release();

      // Reset without publishing: the caller is tearing down.
      state = IdleWakeLockState;
    },
  };
}
