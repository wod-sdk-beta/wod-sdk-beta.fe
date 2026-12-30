import { AppErrorType, type AppError } from '../foundation/results';
import type { Reporter } from '../reporting';
import { feedbackBus } from './FeedbackBus';
import type { FeedbackBus } from './FeedbackBusModels';
import { NoticeTone, type FeedbackNotice } from './FeedbackNotice';

/** The failure types offering a report: defects and outages, not what the user can fix. */
export const DefaultReportableErrorTypes: ReadonlyArray<AppErrorType> = Object.freeze([
  AppErrorType.Unexpected,
  AppErrorType.Unavailable,
  AppErrorType.Timeout,
]);

/** Defines the options for {@link feedbackQueryErrors}. */
export interface FeedbackQueryErrorsOptions {
  /** Captures each reportable failure and offers its send on the notice. */
  readonly reporter?: Pick<Reporter, 'capture'>;
  /** Decides which failures offer a report. Default: the type is in {@link DefaultReportableErrorTypes}. */
  readonly isReportable?: (error: AppError) => boolean;
}

/** Maps the catalog's display-safe message without exposing raw exception or server diagnostics. */
export function toErrorNotice(error: AppError): FeedbackNotice {
  return { tone: NoticeTone.Danger, title: error.message };
}

/** Turns query failures into notices; cancellation and 401 stay quiet. */
export function feedbackQueryErrors(
  bus: FeedbackBus = feedbackBus,
  options: FeedbackQueryErrorsOptions = {},
): (error: AppError) => void {
  const { reporter } = options;
  const isReportable = options.isReportable ?? ((error: AppError) => DefaultReportableErrorTypes.includes(error.type));
  return (error) => {
    if (error.type === AppErrorType.Cancelled || error.type === AppErrorType.Unauthorized) return;
    const notice = toErrorNotice(error);
    bus.notify(reporter && isReportable(error) ? { ...notice, report: reporter.capture(error).send } : notice);
  };
}
