import type { NoticeCompactCopy, NoticePriority, NoticeProgress } from '../../../feedback';
import type { Severity } from '../../../foundation/styles';
import type { ReportSend } from '../../../reporting';
import type { ToastSurface } from '../toast/ToastSurface';
import type { ToastGroup } from './ToastGroup';
import type { ToastTimer } from './ToastTimer';
import type { ToastNode } from './ToastNode';

/** Defines the content and behaviour of one toast. */
export interface ToastOptions {
  /** The heading line. */
  readonly title?: ToastNode;

  /** The body text below the title. */
  readonly description?: ToastNode;

  /** The short copy shown in the expanded overflow list. */
  readonly compact?: NoticeCompactCopy;

  /** The leading icon. */
  readonly icon?: ToastNode;

  /** The severity palette. */
  readonly severity?: Severity;

  /** Orders the toast and selects its default lifetime. */
  readonly priority?: NoticePriority;

  /** ms before auto-dismiss, over the host's priority, severity and default durations. `Infinity` = sticky. */
  readonly durationMs?: number;

  /** An absolute, unpausable deadline in epoch milliseconds. Overrides the display duration. */
  readonly expiresAtMs?: number;

  /** Overrides the host's pin default for this toast. Sticky and custom-content toasts have no SDK pin. */
  readonly canPin?: boolean;

  /** The action shown under the copy. */
  readonly action?: ToastNode;

  /** Optional content shown under the toast's summary and actions. */
  readonly details?: ToastNode;

  /** @internal The presentation state the feedback adapter supplies for a group of live notices. */
  readonly group?: ToastGroup;

  /** Keeps this toast visible while its async action is pending. The getter may read reactive state. */
  readonly pauseExpiry?: () => boolean;

  /** Sends a one-click report of this failure; the toast renders a Report action with sent and retry states. */
  readonly report?: ReportSend;

  /** Shows the severity's own glyph when no `icon` is given. Default: the ToastHost's `showSeverityIcon`. */
  readonly showSeverityIcon?: boolean;

  /** A custom body in place of the `Toast` chrome; it still animates and dismisses, and owns its close. */
  readonly content?: ToastNode;

  /** Fires when the toast is removed by any route; not fired on a dedup update. */
  readonly onDismiss?: () => void;

  /** Fires when the reader deletes an explicitly retained notification; omitted for transient toasts. */
  readonly onDelete?: () => void;

  /** Dedup key: a `toast` with a showing `key` updates it in place and restarts its timer. */
  readonly key?: string;

  /** How this toast shows its time left. Default: the ToastHost's `timer`. */
  readonly timer?: ToastTimer;

  /** A running operation; the toast stays up until an update sets `progress: undefined`. */
  readonly progress?: NoticeProgress;

  /** The card material for this toast. Default: the ToastHost's `surface`. */
  readonly surface?: ToastSurface;
}
