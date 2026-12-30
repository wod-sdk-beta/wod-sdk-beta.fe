import { onScopeDispose, shallowRef, toValue, watch, type MaybeRefOrGetter, type ShallowRef } from 'vue';
import { MaxTimerMs } from '../../async/Sleep';
import type { AppError, Result } from '../../results';

/** Defines the lifecycle of the latest autosave intent, including a queued trailing write. */
export const AutosaveStatus = {
  /** Refers to no edit to save. */
  Idle: 'idle',
  /** Refers to an edit waiting out the quiet period or an earlier write. */
  Pending: 'pending',
  /** Refers to a write in flight. */
  Saving: 'saving',
  /** Refers to the latest edit saved. */
  Saved: 'saved',
  /** Refers to the latest write failing. */
  Error: 'error',
} as const;

export type AutosaveStatus = (typeof AutosaveStatus)[keyof typeof AutosaveStatus];

/** Tunes autosave timing, gating and failure reporting. */
export interface UseAutosaveOptions {
  /** The quiet period in milliseconds. Defaults to 800; read when an edit is scheduled. */
  readonly delayMs?: MaybeRefOrGetter<number>;
  /** `false` drops pending work and invalidates completion state; `true` again schedules the current value. */
  readonly isEnabled?: MaybeRefOrGetter<boolean>;
  /** Reports a current write's explicit failure or exception while the scope remains enabled and live. */
  readonly onError?: (error: unknown) => void | PromiseLike<void>;
}

/** The current autosave intent and explicit queue controls. */
export interface AutosaveControls {
  readonly status: Readonly<ShallowRef<AutosaveStatus>>;
  /** The latest current-intent failure or exception; cleared by a new edit or cancellation. */
  readonly error: Readonly<ShallowRef<unknown | null>>;
  /** Date.now() when a still-current write last succeeded; obsolete completions do not advance it. */
  readonly lastSavedAt: Readonly<ShallowRef<number | null>>;
  /**
   * Makes pending work ready immediately, still waiting for any active sink. Without pending work this is a no-op.
   */
  flush(): void;
  /** Drops queued work and invalidates active completion state. An already-started sink cannot be undone. */
  cancel(): void;
}

/** Watches edits deeply and saves them one at a time, keeping only the latest behind an active write. */
export function useAutosave<T>(
  value: MaybeRefOrGetter<T>,
  save: (value: T) => void | Result<void, AppError> | PromiseLike<void | Result<void, AppError>>,
  options: UseAutosaveOptions = {},
): AutosaveControls {
  const { delayMs = 800, isEnabled = true, onError } = options;
  const status = shallowRef<AutosaveStatus>(AutosaveStatus.Idle);
  const error = shallowRef<unknown | null>(null);
  const lastSavedAt = shallowRef<number | null>(null);
  let timer: ReturnType<typeof setTimeout> | null = null;
  let isDisposed = false;
  let isRunning = false;
  let pending = false;
  let ready = false;
  let revision = 0;
  const readEnabled = (): boolean => toValue(isEnabled);

  function clearTimer(): void {
    if (timer === null) return;
    clearTimeout(timer);
    timer = null;
  }

  /** Error observers are not allowed to create an unobserved rejection in the scheduler. */
  function reportError(failure: unknown): void {
    if (!onError) return;
    const reportObserverFailure = (observerError: unknown): void => {
      console.error('Autosave onError callback failed', observerError);
    };
    try {
      void Promise.resolve(onError(failure)).catch(reportObserverFailure);
    } catch (observerError) {
      reportObserverFailure(observerError);
    }
  }

  async function execute(currentRevision: number): Promise<void> {
    let failed = false;
    let failure: unknown;
    try {
      const outcome = await save(toValue(value));
      if (outcome && !outcome.ok) {
        failed = true;
        failure = outcome.failure;
      }
    } catch (caught) {
      failed = true;
      failure = caught;
    }
    isRunning = false;
    if (!isDisposed && readEnabled() && currentRevision === revision) {
      status.value = failed ? AutosaveStatus.Error : AutosaveStatus.Saved;
      error.value = failed ? failure : null;
      if (failed) reportError(failure);
      else lastSavedAt.value = Date.now();
    }
    drain();
  }

  function drain(): void {
    if (isDisposed || !readEnabled() || isRunning || !pending || !ready) return;
    clearTimer();
    pending = false;
    ready = false;
    isRunning = true;
    status.value = AutosaveStatus.Saving;
    void execute(revision);
  }

  function flush(): void {
    if (isDisposed || !readEnabled() || !pending) return;
    clearTimer();
    ready = true;
    drain();
  }

  function cancel(): void {
    clearTimer();
    pending = false;
    ready = false;
    revision += 1;
    if (isDisposed) return;
    status.value = AutosaveStatus.Idle;
    error.value = null;
  }

  watch(
    [() => toValue(value), readEnabled],
    () => {
      if (isDisposed) return;
      if (!readEnabled()) {
        cancel();
        return;
      }
      revision += 1;
      clearTimer();
      pending = true;
      ready = false;
      status.value = AutosaveStatus.Pending;
      error.value = null;
      const delay = toValue(delayMs);
      timer = setTimeout(
        () => {
          timer = null;
          ready = true;
          drain();
        },
        Number.isFinite(delay) ? Math.min(Math.max(0, delay), MaxTimerMs) : 800,
      );
    },
    // Invalidate a completion immediately on edit; a queued watcher could otherwise report obsolete success.
    { deep: true, flush: 'sync' },
  );

  onScopeDispose(() => {
    isDisposed = true;
    cancel();
    status.value = AutosaveStatus.Idle;
    error.value = null;
  });
  return { status, error, lastSavedAt, flush, cancel };
}
