import type {
  NoticePriority,
  FeedbackReminderOptions,
  NoticeProgress,
  FeedbackNotice,
  PublishedNotice,
  RetainedSeed,
  NoticeListener,
  RetainedNoticeListener,
  NoticeDismissListener,
  ToastPauseUntil,
  FeedbackNotificationState,
  NotificationStateListener,
} from './FeedbackNotice';

/** Represents the context handed to `onError` when a subscriber throws. */
export interface FeedbackErrorContext {
  /** The listener that threw. */
  readonly listener: NoticeListener;

  /** The notice being delivered when it threw. */
  readonly notice: PublishedNotice;
}

/** Defines the subscriber-failure handler; publishing never breaks the publisher, so a listener throw lands here. */
export type FeedbackErrorHandler = (error: unknown, context: FeedbackErrorContext) => void;

/** Defines the options for `createFeedbackBus`. */
export interface FeedbackBusOptions {
  /** A retained snapshot the app restores, without toasts; every seed starts read. */
  readonly initialRetained?: ReadonlyArray<RetainedSeed>;

  /** How many retained notices are kept, 200 by default, or `Infinity`. */
  readonly maxRetained?: number;

  /** Notices at or above this priority still pop up while pop-ups are paused. Omitted pauses every notice. */
  readonly pauseBypass?: NoticePriority;

  /** Receives a published-notice subscriber's failure; omitted, it is reported as an uncaught error. */
  readonly onError?: FeedbackErrorHandler;

  /** Registers the scheduler and delay for Remind later. */
  readonly reminders?: FeedbackReminderOptions;
}

/** Defines the notices `track()` publishes while work runs and once it settles. */
export interface FeedbackTrackNotices<T> {
  /** The notice published while the work runs; its `progress` marks the operation as running. */
  readonly running: FeedbackNotice;

  /** The notice that replaces it when the work resolves, or a function of the resolved value. */
  readonly success: FeedbackNotice | ((value: T) => FeedbackNotice);

  /** The notice that replaces it when the work rejects, or a function of the rejection. */
  readonly failure: FeedbackNotice | ((error: unknown) => FeedbackNotice);
}

/** Defines the feedback hub between app code and the rendering surface; mount that before publishing. */
export interface FeedbackBus {
  /** Publishes to subscribers and returns the id. Retained notices also update history without a mounted surface. */
  notify(notice: FeedbackNotice): string;

  /** Subscribes to published notices; returns an unsubscribe. */
  subscribe(listener: NoticeListener): () => void;

  /** Returns the newest-first retained snapshot. The array and notice objects are immutable. */
  retained(): ReadonlyArray<PublishedNotice>;

  /** Subscribes to retained snapshots; receives the current snapshot immediately. Listener failures are isolated. */
  subscribeRetained(listener: RetainedNoticeListener): () => void;

  /** Subscribes a toast adapter to removal/reset. Listener failures are isolated. */
  subscribeDismiss(listener: NoticeDismissListener): () => void;

  /** Returns the pop-up pause and unread retained ids for this scope. */
  notificationState(): FeedbackNotificationState;

  /** Subscribes to notification state and immediately receives a snapshot. */
  subscribeNotificationState(listener: NotificationStateListener): () => void;

  /** Hides this scope's visible pop-ups and suppresses new ones until resumed. Use null to resume. */
  setToastPause(until: ToastPauseUntil): void;

  /** Clears every unread id while leaving the retained entries available. */
  markNotificationsRead(): void;

  /** Marks one retained id read; a read or unknown id is a no-op. */
  markRead(id: string): void;

  /** Reports whether pop-ups are paused now (an elapsed timed pause is over) and the notice does not bypass it. */
  suppresses(notice: FeedbackNotice): boolean;

  /** Schedules an eligible notice, then hides it from the live stack. Retained history stays available. */
  readonly remindLater?: (notice: PublishedNotice) => Promise<void>;

  /** Removes a retained notice and closes its toast; a transient or unknown id is a no-op. */
  remove(id: string): void;

  /** Closes the live toast of any id, transient or retained. Retained history and unread state stay untouched. */
  dismiss(id: string): void;

  /** Removes every retained notice and closes their toasts; pause and subscriptions stay. A no-op when empty. */
  clearRetained(): void;

  /**
   * Publishes `running` with progress, then the settled notice under the same id.
   * @remarks Resolves or rejects as the work does; after `reset` or `dispose` it publishes nothing more.
   */
  track<T>(
    work: Promise<T> | ((report: (progress: NoticeProgress) => void) => Promise<T>),
    notices: FeedbackTrackNotices<T>,
  ): Promise<T>;

  /** Clears retained notices and this bus's toasts; subscriptions remain for a new session scope. */
  reset(): void;

  /** Resets and permanently disposes subscriptions. Subsequent publication is a no-op. */
  dispose(): void;
}
