// @wod-sdk-beta/fe/feedback — headless feedback bus: publishers call `notify`, a presentation adapter renders.

// Notice model
export {
  NoticeTone,
  NoticePriority,
  NoticePriorityRank,
  NoticeCategory,
  type NoticeNode,
  type NoticeCompactCopy,
  type NoticeGroup,
  type NoticeProgress,
  type NoticeReminderRequest,
  type FeedbackReminderOptions,
  type FeedbackNotice,
  type PublishedNotice,
  type RetainedSeed,
  type NoticeListener,
  type RetainedNoticeListener,
  type NoticeDismissListener,
  ToastPause,
  type ToastPauseUntil,
  type FeedbackNotificationState,
  type NotificationStateListener,
} from './FeedbackNotice';

// Bus — contract, hub factory, default singleton
export type {
  FeedbackBus,
  FeedbackTrackNotices,
  FeedbackBusOptions,
  FeedbackErrorContext,
  FeedbackErrorHandler,
} from './FeedbackBusModels';
export { createFeedbackBus, feedbackBus, notify } from './FeedbackBus';

// Query bridge — plugs the bus into `createQueryClient({ onError })`, optionally with one-click reports
export {
  feedbackQueryErrors,
  toErrorNotice,
  DefaultReportableErrorTypes,
  type FeedbackQueryErrorsOptions,
} from './FeedbackQueryErrors';

// Session expiry — one neutral notice for `bridge.subscribeExpired`; a 401 never becomes an error toast
export { feedbackSessionExpiry, SessionExpiredNotice } from './FeedbackSessionExpiry';
