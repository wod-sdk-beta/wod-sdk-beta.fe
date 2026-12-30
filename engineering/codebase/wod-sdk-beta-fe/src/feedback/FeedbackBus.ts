import { MaxTimerMs } from '../foundation/async/Sleep';
import { createListenerSet, runIsolated } from '../foundation/state/ListenerSet';
import type { FeedbackBus, FeedbackBusOptions, FeedbackTrackNotices } from './FeedbackBusModels';
import {
  NoticeCategory,
  NoticePriority,
  NoticePriorityRank,
  ToastPause,
  type FeedbackNotice,
  type FeedbackNotificationState,
  type NoticeDismissListener,
  type NoticeListener,
  type NoticeProgress,
  type NotificationStateListener,
  type PublishedNotice,
  type RetainedNoticeListener,
  type ToastPauseUntil,
} from './FeedbackNotice';

/** @internal The default cap on retained notices. */
const DefaultMaxRetained = 200;

/** @internal Reports whether a value is a finite millisecond count. */
function isFiniteMs(value: number | undefined): value is number {
  return value !== undefined && Number.isFinite(value);
}

/**
 * Creates a {@link FeedbackBus}; most apps use {@link feedbackBus}.
 * @remarks `onError` hears failing subscribers, which are otherwise reported as uncaught.
 */
export function createFeedbackBus(options: FeedbackBusOptions = {}): FeedbackBus {
  const { onError, reminders, pauseBypass } = options;
  if (reminders && (!Number.isFinite(reminders.delayMs) || reminders.delayMs <= 0)) {
    throw new RangeError('Reminder delay must be finite and positive.');
  }
  const maxRetained = options.maxRetained === undefined ? DefaultMaxRetained : options.maxRetained;
  if (maxRetained !== Infinity && !(Number.isInteger(maxRetained) && maxRetained > 0)) {
    throw new RangeError('Retained limit must be a positive integer or Infinity.');
  }
  if (pauseBypass !== undefined && !Object.values<string>(NoticePriority).includes(pauseBypass)) {
    throw new RangeError('Pause bypass must be a notice priority.');
  }
  const listeners = new Set<NoticeListener>();
  const retainedListeners = createListenerSet<Parameters<RetainedNoticeListener>>();
  const dismissListeners = createListenerSet<Parameters<NoticeDismissListener>>();
  const notificationListeners = createListenerSet<Parameters<NotificationStateListener>>();
  const unread = new Set<string>();
  const scheduling = new Map<string, { key: string; controller: AbortController; pending: Promise<void> }>();
  let pausedUntil: ToastPauseUntil = null;
  let resumeTimer: ReturnType<typeof setTimeout> | undefined;
  let notificationSnapshot: FeedbackNotificationState = Object.freeze({
    pausedUntil,
    unreadCount: 0,
    unreadIds: Object.freeze([]),
  });
  const seededAtMs = Date.now();
  let notices: ReadonlyArray<PublishedNotice> = Object.freeze(
    capped([
      ...new Map(
        (options.initialRetained ?? []).map((seed) => [
          seed.id,
          Object.freeze({
            ...seed,
            category: NoticeCategory.Retained,
            publishedAtMs: isFiniteMs(seed.publishedAtMs) ? seed.publishedAtMs : seededAtMs,
          }),
        ]),
      ).values(),
    ]),
  );
  let idSeq = 0;
  let disposed = false;
  const nextId = (): string => {
    let id: string;
    do {
      id = `n_${++idSeq}`;
    } while (notices.some((notice) => notice.id === id));
    return id;
  };

  /** Keeps the newest `maxRetained` entries of a newest-first list; dropped ids leave unread and reminders. */
  function capped(list: ReadonlyArray<PublishedNotice>): ReadonlyArray<PublishedNotice> {
    if (list.length <= maxRetained) return list;
    for (const dropped of list.slice(maxRetained)) {
      unread.delete(dropped.id);
      cancelReminder(dropped.id);
    }
    return list.slice(0, maxRetained);
  }

  const publishRetained = (): void => retainedListeners.emit(notices);

  function publishNotificationState(): void {
    const unreadIds = notices.filter((notice) => unread.has(notice.id)).map((notice) => notice.id);
    const previous = notificationSnapshot.unreadIds;
    if (
      notificationSnapshot.pausedUntil === pausedUntil &&
      previous.length === unreadIds.length &&
      previous.every((id, index) => id === unreadIds[index])
    ) {
      return;
    }
    notificationSnapshot = Object.freeze({
      pausedUntil,
      unreadCount: unreadIds.length,
      unreadIds: Object.freeze(unreadIds),
    });
    notificationListeners.emit(notificationSnapshot);
  }

  function scheduleResume(): void {
    clearTimeout(resumeTimer);
    if (typeof pausedUntil !== 'number') return;
    const wait = Math.max(1, pausedUntil - Date.now());
    resumeTimer = setTimeout(
      () => {
        if (typeof pausedUntil === 'number' && pausedUntil <= Date.now()) setToastPause(null);
        else scheduleResume();
      },
      Math.min(wait, MaxTimerMs),
    );
  }

  function setToastPause(until: ToastPauseUntil): void {
    if (disposed) return;
    const next =
      until === ToastPause.Manual ||
      (typeof until === 'number' && Number.isFinite(new Date(until).getTime()) && until > Date.now())
        ? until
        : null;
    if (next === pausedUntil) return;
    const starting = pausedUntil === null && next !== null;
    pausedUntil = next;
    scheduleResume();
    publishNotificationState();
    if (starting) dismissListeners.emit(null);
  }

  function notificationState(): FeedbackNotificationState {
    if (typeof pausedUntil === 'number' && pausedUntil <= Date.now()) setToastPause(null);
    return notificationSnapshot;
  }

  function suppresses(notice: FeedbackNotice): boolean {
    if (notificationState().pausedUntil === null) return false;
    if (pauseBypass === undefined) return true;
    return NoticePriorityRank[notice.priority ?? NoticePriority.Normal] < NoticePriorityRank[pauseBypass];
  }

  function cancelReminder(id: string): void {
    const current = scheduling.get(id);
    scheduling.delete(id);
    current?.controller.abort();
  }

  // The session scope work belongs to: what started before a reset reports nothing after it.
  let generation = 0;

  const reset = (): void => {
    generation += 1;
    for (const id of scheduling.keys()) cancelReminder(id);
    clearTimeout(resumeTimer);
    pausedUntil = null;
    unread.clear();
    notices = Object.freeze([]);
    publishRetained();
    publishNotificationState();
    dismissListeners.emit(null);
  };

  const remindLater = reminders
    ? (notice: PublishedNotice): Promise<void> => {
        const key = notice.reminderKey;
        if (disposed || !key || Number.isFinite(notice.expiresAtMs)) {
          return Promise.reject(new Error('This notice cannot be scheduled.'));
        }
        const existing = scheduling.get(notice.id);
        if (existing?.key === key) return existing.pending;
        cancelReminder(notice.id);
        const controller = new AbortController();
        const { signal } = controller;
        const request = { noticeId: notice.id, key, dueAtMs: Date.now() + reminders.delayMs };
        const pending = Promise.resolve()
          .then(() => {
            signal.throwIfAborted();
            return reminders.schedule(request, signal);
          })
          .then(() => {
            signal.throwIfAborted();
            dismissListeners.emit(notice.id);
          })
          .finally(() => {
            if (scheduling.get(notice.id)?.controller === controller) scheduling.delete(notice.id);
          });
        scheduling.set(notice.id, { key, controller, pending });
        return pending;
      }
    : undefined;

  /** Reports whether a republished retained entry changed what the reader sees: its title, description or tone. */
  function isNews(previous: PublishedNotice, next: PublishedNotice): boolean {
    return previous.title !== next.title || previous.description !== next.description || previous.tone !== next.tone;
  }

  function notify(notice: FeedbackNotice): string {
    const id = notice.id ?? nextId();
    const existingEntry = notices.find((item) => item.id === id);
    const published: PublishedNotice = Object.freeze({
      ...notice,
      id,
      publishedAtMs:
        existingEntry?.publishedAtMs ?? (isFiniteMs(notice.publishedAtMs) ? notice.publishedAtMs : Date.now()),
    });
    if (disposed) return id;
    notificationState();
    const pending = scheduling.get(id);
    if (pending && pending.key !== published.reminderKey) cancelReminder(id);
    const retained = notice.category === NoticeCategory.Retained;
    if (retained || existingEntry) {
      notices = Object.freeze(
        capped(
          retained
            ? existingEntry
              ? notices.map((item) => (item.id === id ? published : item))
              : [published, ...notices]
            : notices.filter((item) => item.id !== id),
        ),
      );
      // A progress tick or other unchanged republish keeps the reader's read mark; new copy or a new tone is news.
      if (!retained) unread.delete(id);
      else if (!existingEntry || isNews(existingEntry, published)) unread.add(id);
      publishRetained();
      publishNotificationState();
    }
    // Each subscriber runs in isolation; a throw costs only its own delivery and surfaces on `onError`.
    for (const listener of [...listeners]) {
      runIsolated(
        () => listener(published),
        onError && ((failure) => onError(failure, { listener, notice: published })),
      );
    }
    return id;
  }

  /** Republishes a notice under the tracked id with `progress` removed — the operation is over. */
  function settle(notice: FeedbackNotice, id: string): void {
    const settled: { -readonly [K in keyof FeedbackNotice]: FeedbackNotice[K] } = { ...notice, id };
    delete settled.progress;
    notify(settled);
  }

  function track<T>(
    work: Promise<T> | ((report: (progress: NoticeProgress) => void) => Promise<T>),
    tracked: FeedbackTrackNotices<T>,
  ): Promise<T> {
    const id = tracked.running.id ?? nextId();
    const started = generation;
    let finished = false;
    const showProgress = (progress: NoticeProgress): void => {
      if (!finished && started === generation) notify({ ...tracked.running, id, progress });
    };
    showProgress(tracked.running.progress ?? {});
    let operation: Promise<T>;
    try {
      operation = Promise.resolve(typeof work === 'function' ? work(showProgress) : work);
    } catch (failure) {
      operation = Promise.reject(failure);
    }
    const failureFor = (error: unknown): FeedbackNotice =>
      typeof tracked.failure === 'function' ? tracked.failure(error) : tracked.failure;
    /** Settles the card even when a formatter throws, then rejects with that error. */
    const conclude = (build: () => FeedbackNotice, isSuccess: boolean): void => {
      finished = true;
      if (disposed || started !== generation) return;
      let notice: FeedbackNotice;
      try {
        notice = build();
      } catch (formatterError) {
        let fallback: FeedbackNotice = tracked.running;
        if (isSuccess) {
          try {
            fallback = failureFor(formatterError);
          } catch {
            // The failure formatter threw as well; the running copy stands in.
          }
        }
        settle(fallback, id);
        throw formatterError;
      }
      settle(notice, id);
    };
    return operation.then(
      (value) => {
        conclude(() => (typeof tracked.success === 'function' ? tracked.success(value) : tracked.success), true);
        return value;
      },
      (failure: unknown) => {
        conclude(() => failureFor(failure), false);
        throw failure;
      },
    );
  }

  return {
    notify,

    subscribe(listener: NoticeListener): () => void {
      if (disposed) return () => undefined;
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },

    retained: () => notices,

    subscribeRetained(listener): () => void {
      runIsolated(() => listener(notices));
      if (disposed) return () => undefined;
      return retainedListeners.add(listener);
    },

    subscribeDismiss(listener): () => void {
      if (disposed) return () => undefined;
      return dismissListeners.add(listener);
    },

    notificationState,

    subscribeNotificationState(listener): () => void {
      const state = notificationState();
      runIsolated(() => listener(state));
      if (disposed) return () => undefined;
      return notificationListeners.add(listener);
    },

    setToastPause,

    markNotificationsRead(): void {
      unread.clear();
      publishNotificationState();
    },

    markRead(id): void {
      if (unread.delete(id)) publishNotificationState();
    },

    suppresses,

    remindLater,

    remove(id): void {
      if (disposed || !notices.some((notice) => notice.id === id)) return;
      cancelReminder(id);
      notices = Object.freeze(notices.filter((notice) => notice.id !== id));
      unread.delete(id);
      publishRetained();
      publishNotificationState();
      dismissListeners.emit(id);
    },

    dismiss(id): void {
      if (!disposed) dismissListeners.emit(id);
    },

    clearRetained(): void {
      if (disposed || notices.length === 0) return;
      const ids = notices.map((notice) => notice.id);
      for (const id of ids) cancelReminder(id);
      unread.clear();
      notices = Object.freeze([]);
      publishRetained();
      publishNotificationState();
      for (const id of ids) dismissListeners.emit(id);
    },

    track,

    reset,

    dispose(): void {
      if (disposed) return;
      disposed = true;
      reset();
      listeners.clear();
      retainedListeners.clear();
      dismissListeners.clear();
      notificationListeners.clear();
    },
  };
}

/** The default app-wide bus — what `notify` and the adapters bind to unless handed an explicit bus. */
export const feedbackBus: FeedbackBus = createFeedbackBus();

/** Publishes a notice on the default {@link feedbackBus} — the `notify({ tone, title })` entry point. */
export function notify(notice: FeedbackNotice): string {
  return feedbackBus.notify(notice);
}
