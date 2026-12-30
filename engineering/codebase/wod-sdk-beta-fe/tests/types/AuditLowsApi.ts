import type { ClipboardFailure } from '@src/foundation/clipboard';
import type { PositionFailure } from '@src/foundation/geolocation';
import { ShareFailureCode, type ShareFailure } from '@src/foundation/share';
import type { OrientationLockFailure, ScreenFailure } from '@src/foundation/screen';
import type { FloatingCorner } from '@src/foundation/styles';
import { BackToTopButton, FabButton, SpeedDialGroup, SpeedDialGroupDirection } from '@src/presentation/actions';
import type { TextInputProps } from '@src/presentation/forms/textInput';
// @ts-expect-error P12: SeparatorLayout is gone; `<DividerLayout is-decorative>` replaces it
import { SeparatorLayout } from '@src/presentation/layout';

/* Compiled by vue-tsc: the F5 audit-lows API. Each `@ts-expect-error` marks an API the SDK dropped or renamed; an
   unused directive means the old API compiles again. The file grows phase by phase. */

// P8: a capability failure is named by `code`, never by `status` (FE1-15).
declare const clipboardFailure: ClipboardFailure;
declare const positionFailure: PositionFailure;
declare const shareFailure: ShareFailure;
declare const screenFailure: ScreenFailure;
declare const orientationLockFailure: OrientationLockFailure;

const clipboardCode: 'denied' | 'unsupported' | 'failed' = clipboardFailure.code;
const positionCode: 'denied' | 'unavailable' | 'timeout' | 'unsupported' | 'failed' = positionFailure.code;
const shareCode: 'cancelled' | 'unsupported' | 'denied' | 'failed' = shareFailure.code;
const screenCode: 'unsupported' | 'denied' | 'requiresGesture' | 'failed' = screenFailure.code;
const orientationLockCode: 'unsupported' | 'denied' | 'requiresGesture' | 'failed' | 'requiresFullscreen' =
  orientationLockFailure.code;

// @ts-expect-error ClipboardFailure is named by `code`; `status` is gone
const clipboardStatus = clipboardFailure.status;

// @ts-expect-error PositionFailure is named by `code`; `status` is gone
const positionStatus = positionFailure.status;

// @ts-expect-error ShareFailure is named by `code`; `status` is gone
const shareStatus = shareFailure.status;

// @ts-expect-error ScreenFailure is named by `code`; `status` is gone
const screenStatus = screenFailure.status;

// @ts-expect-error OrientationLockFailure is named by `code`; `status` is gone
const orientationLockStatus = orientationLockFailure.status;

// A user cancel is `cancelled` in share, as it is in speech and media.
const cancelled: typeof ShareFailureCode.Cancelled = 'cancelled';

// @ts-expect-error ShareFailureCode.Dismissed was renamed to Cancelled
const dismissed = ShareFailureCode.Dismissed;

// P10: floating positions are named by the writing direction (FE2-16).
const corner: FloatingCorner = 'bottom-end';

// @ts-expect-error the physical corner `bottom-right` was renamed `bottom-end`
const oldCorner: FloatingCorner = 'bottom-right';

// @ts-expect-error SpeedDialGroupDirection.Left was renamed Start
const oldLeft = SpeedDialGroupDirection.Left;

// @ts-expect-error SpeedDialGroupDirection.Right was renamed End
const oldRight = SpeedDialGroupDirection.Right;

/* The props a template is checked against, read off the three components: each takes the logical corner. */
type FloatingPropsContract = {
  backToTop: InstanceType<typeof BackToTopButton>['$props'];
  fab: InstanceType<typeof FabButton>['$props'];
  speedDial: InstanceType<typeof SpeedDialGroup>['$props'];
};

const floatingProps: FloatingPropsContract = {
  backToTop: { position: 'bottom-end' },
  fab: { position: 'top-center', 'aria-label': 'Add' },
  speedDial: { position: 'bottom-start', direction: 'start' },
};

// @ts-expect-error BackToTopButton `position: 'bottom-right'` was renamed `bottom-end`
const oldBackToTop: FloatingPropsContract['backToTop'] = { position: 'bottom-right' };

// @ts-expect-error FabButton `position: 'bottom-left'` was renamed `bottom-start`
const oldFab: FloatingPropsContract['fab'] = { position: 'bottom-left', 'aria-label': 'Add' };

// @ts-expect-error SpeedDialGroup `position: 'top-right'` was renamed `top-end`
const oldSpeedDial: FloatingPropsContract['speedDial'] = { position: 'top-right' };

// @ts-expect-error SpeedDialGroup `direction: 'left'` was renamed `start`
const oldDirection: FloatingPropsContract['speedDial'] = { direction: 'left' };

// P11: a TextInput holds text; numbers go to NumberInput (FE3-07).
const textValue: TextInputProps = { modelValue: 'text' };

// @ts-expect-error TextInput's modelValue is a string; a number belongs to NumberInput
const numberValue: TextInputProps = { modelValue: 3 };

// @ts-expect-error TextInput's defaultValue is a string too
const numberDefault: TextInputProps = { defaultValue: 3 };

// P12: the removed component has no export to lean on.
const gone: unknown = SeparatorLayout;

void [
  textValue,
  numberValue,
  numberDefault,
  gone,
  corner,
  oldCorner,
  oldLeft,
  oldRight,
  floatingProps,
  oldBackToTop,
  oldFab,
  oldSpeedDial,
  oldDirection,
  orientationLockCode,
  orientationLockStatus,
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
