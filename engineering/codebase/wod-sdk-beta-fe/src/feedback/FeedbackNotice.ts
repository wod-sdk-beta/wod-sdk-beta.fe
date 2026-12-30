import type { VNode } from 'vue';

import { Severity } from '../foundation/styles';
import type { ReportSend } from '../reporting';

/** Defines the tone of a notice — the house `Severity` vocabulary minus `neutral` (a notice always carries intent). */
export const NoticeTone = {
  /** Refers to an informational notice. */
  Info: Severity.Info,
  /** Refers to a positive / success notice. */
  Success: Severity.Success,
  /** Refers to a caution / warning notice. */
  Warning: Severity.Warning,
  /** Refers to a destructive / error notice. */
  Danger: Severity.Danger,
} as const;

export type NoticeTone = (typeof NoticeTone)[keyof typeof NoticeTone];

/** Defines how urgently a live notice needs attention. Equal priorities retain their delivery order. */
export const NoticePriority = {
  /** Refers to a passive update whose result is already visible. */
  Low: 'low',
  /** Refers to a routine confirmation. */
  Normal: 'normal',
  /** Refers to a task outcome or progress update people are waiting on. */
  High: 'high',
  /** Refers to an immediate decision, such as an Undo with a real deadline. */
  Urgent: 'urgent',
} as const;

export type NoticePriority = (typeof NoticePriority)[keyof typeof NoticePriority];

/** The sort rank of each priority; a higher rank sits closer to the stack's anchor. */
export const NoticePriorityRank: Readonly<Record<NoticePriority, number>> = Object.freeze({
  [NoticePriority.Low]: 0,
  [NoticePriority.Normal]: 1,
  [NoticePriority.High]: 2,
  [NoticePriority.Urgent]: 3,
});

/** Represents a renderable slice of a notice — a string or a caller-built VNode. */
export type NoticeNode = string | VNode;

/** Represents the copy shown when a notice is read in a compact list. */
export interface NoticeCompactCopy {
  /** The headline in the compact list. */
  readonly title: NoticeNode;

  /** The optional supporting body in the compact list. */
  readonly description?: NoticeNode;
}

/** Defines whether a notice is toast-only or remains in the explicit notification center. */
export const NoticeCategory = {
  /** Refers to a transient toast; dismissal leaves no history. */
  Transient: 'transient',
  /** Refers to a notice retained in this bus until removed or the scope resets. */
  Retained: 'retained',
} as const;

export type NoticeCategory = (typeof NoticeCategory)[keyof typeof NoticeCategory];

/** Joins live notices with the same key behind one expandable toast. Each notice keeps its own identity. */
export interface NoticeGroup {
  /** The key shared by every notice that joins the group. */
  readonly key: string;

  /** The summary title shown while the group holds more than one notice. */
  readonly title: string;
}

/** Represents the stable identifiers and due time passed to the owning product's reminder scheduler. */
export interface NoticeReminderRequest {
  /** The id of the notice to remind about. */
  readonly noticeId: string;

  /** The notice's `reminderKey`, which the product can resolve after a reload. */
  readonly key: string;

  /** The epoch milliseconds when the reminder falls due. */
  readonly dueAtMs: number;
}

/** Defines reminder scheduling for a feedback scope; the product delivers due notices through its bus. */
export interface FeedbackReminderOptions {
  /** The delay before a reminder falls due, in ms. Finite and positive. */
  readonly delayMs: number;

  /** Records one reminder; resolving hides the notice, and `signal` aborts when the notice is removed or replaced. */
  readonly schedule: (request: NoticeReminderRequest, signal: AbortSignal) => Promise<void>;
}

/** Defines a running operation's progress; omit `value` when indeterminate, and `max` defaults to 1. */
export interface NoticeProgress {
  /** How much work is done, between 0 and `max`. Omitted means indeterminate. */
  readonly value?: number;

  /** The value that counts as complete. A surface treats an omitted `max` as 1. */
  readonly max?: number;

  /** Optional text describing the current step. */
  readonly label?: string;
}

/** Represents a notice published on the bus — the headless payload a presentation adapter renders. */
export interface FeedbackNotice {
  /** The semantic tone — maps 1:1 onto the toast `severity` vocabulary. */
  readonly tone: NoticeTone;

  /** Controls stack position and selects the configured default lifetime. */
  readonly priority?: NoticePriority;

  /** Defaults to transient; retained notices remain in this bus's in-memory notification center. */
  readonly category?: NoticeCategory;

  /** The headline. */
  readonly title: NoticeNode;

  /** The optional supporting body. */
  readonly description?: NoticeNode;

  /** Optional shorter copy for expanded groups and stack overflow. The default toast keeps its full copy. */
  readonly compact?: NoticeCompactCopy;

  /** Additional content revealed in the toast on demand. */
  readonly details?: NoticeNode;

  /** An explicit grouping key and summary title. Omit to deliver a separate toast. */
  readonly group?: NoticeGroup;

  /** An optional action slot (e.g. a retry button) — passed through to the rendering surface. */
  readonly action?: NoticeNode;

  /** Overrides the action in History. Set false for a toast-only action. Deadlines apply in both places. */
  readonly historyAction?: NoticeNode | false;

  /** A one-click report of the failure behind this notice, from a captured incident. */
  readonly report?: ReportSend;

  /** An optional stable identity, assigned by the bus (`n_<seq>`) when omitted. Set it to dedupe later. */
  readonly id?: string;

  /** ms before the rendering surface auto-dismisses. Surface default when omitted; `Infinity` = sticky. */
  readonly durationMs?: number;

  /** Absolute deadline in epoch milliseconds. It takes precedence over the display duration and cannot pause. */
  readonly expiresAtMs?: number;

  /** Overrides the host's pin default for this toast. */
  readonly canPin?: boolean;

  /** Enables Remind later when the bus has a scheduler. Use a stable key the product can resolve after reload. */
  readonly reminderKey?: string;

  /** Marks the operation as running, shown sticky; republish the id without it to finish. */
  readonly progress?: NoticeProgress;

  /** Epoch milliseconds of the first publication, `Date.now()` by default and kept on republish. */
  readonly publishedAtMs?: number;
}

/** Represents a notice as delivered to subscribers — identity and publication time always assigned. */
export interface PublishedNotice extends FeedbackNotice {
  readonly id: string;
  readonly publishedAtMs: number;
}

/** Represents a retained notice a product restores through `initialRetained`; its id is required. */
export type RetainedSeed = FeedbackNotice & { readonly id: string };

/** Defines a listener notified on every published notice. */
export type NoticeListener = (notice: PublishedNotice) => void;

/** Defines a listener receiving the complete retained snapshot, including an immediate initial snapshot. */
export type RetainedNoticeListener = (notices: ReadonlyArray<PublishedNotice>) => void;

/** Defines a toast dismissal listener; null closes every toast belonging to this bus. */
export type NoticeDismissListener = (id: string | null) => void;

/** Defines a pop-up pause with no deadline. */
export const ToastPause = {
  /** Refers to pop-ups held until the person resumes them. */
  Manual: 'manual',
} as const;

export type ToastPause = (typeof ToastPause)[keyof typeof ToastPause];

/** Defines a pop-up pause: an epoch deadline, a `ToastPause`, or `null` for active pop-ups. */
export type ToastPauseUntil = number | ToastPause | null;

/** Represents the pop-up pause and the unread retained ids of a feedback scope. */
export interface FeedbackNotificationState {
  /** The pause in effect, or `null` while pop-ups are active. */
  readonly pausedUntil: ToastPauseUntil;

  /** Equals `unreadIds.length`. */
  readonly unreadCount: number;

  /** The unread retained ids, newest-first in the order of the retained list. */
  readonly unreadIds: ReadonlyArray<string>;
}

/** Defines a listener receiving the notification state, including an immediate initial snapshot. */
export type NotificationStateListener = (state: FeedbackNotificationState) => void;
