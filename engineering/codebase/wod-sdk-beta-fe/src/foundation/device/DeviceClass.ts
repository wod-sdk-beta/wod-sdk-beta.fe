import { Breakpoint } from './enums/Breakpoint';
import { DeviceClass, DeviceClassOrder } from './enums/DeviceClass';
import { PointerType } from './enums/PointerType';

/** Defines the `md` and `lg` breakpoints (px): below `md` is a phone, below `lg` a tablet. */
export type DeviceScale = Readonly<Record<typeof Breakpoint.Md | typeof Breakpoint.Lg, number>>;

/** The height under which a touch device is a phone whatever its width (px). */
export const ShortHeightPx = 500;

/** The media query for a viewport shorter than `ShortHeightPx`. */
export const ShortHeightQuery = `(max-height: ${ShortHeightPx - 1}px)`;

/** Defines the viewport and primary pointer a device is classified from. */
export interface DeviceMeasure {
  /** The viewport width (px). */
  readonly width: number;
  /** The viewport height (px). */
  readonly height: number;
  /** The primary pointer's precision; only `coarse` changes the answer. */
  readonly pointer: PointerType;
}

/**
 * Classifies a device from its viewport and primary pointer (DeviceClass.spec.md).
 *
 * @param measure The viewport size and primary pointer.
 * @param scale The app's `md` and `lg`; a scale without both reads as desktop.
 */
export function detectDeviceClass(measure: DeviceMeasure, scale: DeviceScale): DeviceClass {
  const { width, height, pointer } = measure;
  if (width < scale.md || (pointer === PointerType.Coarse && height < ShortHeightPx)) return DeviceClass.Phone;
  if (width < scale.lg) return DeviceClass.Tablet;
  return DeviceClass.Desktop;
}

/**
 * Maps a detected class onto a declared one: the largest not wider, else the smallest declared.
 *
 * @param detected The detected class.
 * @param targets The classes the product declares; empty or missing keeps `detected`.
 */
export function resolveDeviceClass(detected: DeviceClass, targets?: ReadonlyArray<DeviceClass>): DeviceClass {
  const declared = DeviceClassOrder.filter((candidate) => targets?.includes(candidate));
  const rank = DeviceClassOrder.indexOf(detected);
  let served: DeviceClass | undefined;
  for (const candidate of declared) {
    if (DeviceClassOrder.indexOf(candidate) <= rank) served = candidate;
  }
  return served ?? declared[0] ?? detected;
}
