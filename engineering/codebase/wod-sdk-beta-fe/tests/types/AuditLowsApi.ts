import type { ClipboardFailure } from '@src/foundation/clipboard';
import type { PositionFailure } from '@src/foundation/geolocation';
import { ShareFailureCode, type ShareFailure } from '@src/foundation/share';
import type { ScreenFailure } from '@src/foundation/screen';

/* Compiled by vue-tsc: the F5 audit-lows API. Each `@ts-expect-error` marks an API the SDK dropped or renamed; an
   unused directive means the old API compiles again. The file grows phase by phase. */

// P8: a capability failure is named by `code`, never by `status` (FE1-15).
declare const clipboardFailure: ClipboardFailure;
declare const positionFailure: PositionFailure;
declare const shareFailure: ShareFailure;
declare const screenFailure: ScreenFailure;

const clipboardCode: 'denied' | 'unsupported' | 'failed' = clipboardFailure.code;
const positionCode: 'denied' | 'unavailable' | 'timeout' | 'unsupported' | 'failed' = positionFailure.code;
const shareCode: 'cancelled' | 'unsupported' | 'failed' = shareFailure.code;
const screenCode: 'unsupported' | 'denied' | 'requires-gesture' | 'failed' = screenFailure.code;

// @ts-expect-error ClipboardFailure is named by `code`; `status` is gone
const clipboardStatus = clipboardFailure.status;

// @ts-expect-error PositionFailure is named by `code`; `status` is gone
const positionStatus = positionFailure.status;

// @ts-expect-error ShareFailure is named by `code`; `status` is gone
const shareStatus = shareFailure.status;

// @ts-expect-error ScreenFailure is named by `code`; `status` is gone
const screenStatus = screenFailure.status;

// A user cancel is `cancelled` in share, as it is in speech and media.
const cancelled: typeof ShareFailureCode.Cancelled = 'cancelled';

// @ts-expect-error ShareFailureCode.Dismissed was renamed to Cancelled
const dismissed = ShareFailureCode.Dismissed;

void [
  clipboardCode,
  positionCode,
  shareCode,
  screenCode,
  clipboardStatus,
  positionStatus,
  shareStatus,
  screenStatus,
  cancelled,
  dismissed,
];
