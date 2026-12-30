import { computed, inject, type ComputedRef } from 'vue';
import { DeviceClass, DeviceClassKey, TailwindBreakpoints, useMediaQuery } from '../../../foundation/device';

/** Returns whether the calendar serves its phone layout: dots instead of pills, a day list for the time grid. */
export function useIsPhone(): ComputedRef<boolean> {
  // An optional read: `useDeviceClass()` throws in an app that provides no device targets.
  const provided = inject(DeviceClassKey, null);
  const isViewportPhone = useMediaQuery(`(width < ${TailwindBreakpoints.sm}px)`);
  return computed(() => (provided ? provided.effective.value === DeviceClass.Phone : isViewportPhone.value));
}
