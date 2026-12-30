import {
  computed,
  inject,
  onScopeDispose,
  provide,
  shallowRef,
  toValue,
  watch,
  type ComputedRef,
  type InjectionKey,
  type MaybeRefOrGetter,
} from 'vue';

import { onClientReady } from '../../dom';
import { useBreakpointUp } from './UseBreakpointRange';
import { useMediaQuery } from './UseMediaQuery';
import { usePointerType } from './UsePointer';

import {
  detectDeviceClass,
  resolveDeviceClass,
  ShortHeightPx,
  ShortHeightQuery,
  type DeviceScale,
} from '../DeviceClass';
import { Breakpoint } from '../enums/Breakpoint';
import { DeviceClass } from '../enums/DeviceClass';
import { PointerType } from '../enums/PointerType';

/** The attribute `provideDeviceTargets` keeps on `<html>` with the effective class. */
export const DeviceClassAttribute = 'data-device-class';

/** Defines the options of `useDeviceClass`. */
export interface DeviceClassOptions {
  /** The app's breakpoints, holding `md` and `lg`. */
  readonly scale: MaybeRefOrGetter<DeviceScale>;

  /** The classes the product serves; omitted or empty keeps the detected one. */
  readonly targets?: MaybeRefOrGetter<ReadonlyArray<DeviceClass> | undefined>;
}

/** Defines what `useDeviceClass` returns. */
export interface DeviceClassState {
  /** What the device is; `desktop` under SSR and until mounted. */
  readonly detected: ComputedRef<DeviceClass>;

  /** The declared class that serves the device; lay out by this one. */
  readonly effective: ComputedRef<DeviceClass>;

  /** Whether the viewport is shorter than 500px. */
  readonly isShortHeight: ComputedRef<boolean>;

  /** Whether the primary pointer is a finger; size hit targets by this, not by the class. */
  readonly isCoarsePointer: ComputedRef<boolean>;
}

/** The injection key `provideDeviceTargets` fills and `useDeviceClass()` reads. */
export const DeviceClassKey: InjectionKey<DeviceClassState> = Symbol('wod.deviceClass');

function createDeviceClass(options: DeviceClassOptions): DeviceClassState {
  const scale = computed(() => toValue(options.scale));
  const targets = computed(() => toValue(options.targets));
  const atLeastMd = useBreakpointUp(scale, Breakpoint.Md);
  const atLeastLg = useBreakpointUp(scale, Breakpoint.Lg);
  const shortHeight = useMediaQuery(ShortHeightQuery);
  const pointer = usePointerType();

  // The server has no media features and the first render must match it.
  const mounted = shallowRef(false);
  onClientReady(() => {
    mounted.value = true;
  });

  const detected = computed<DeviceClass>(() => {
    if (!mounted.value) return DeviceClass.Desktop;
    const { md, lg } = scale.value;
    return detectDeviceClass(
      {
        width: atLeastLg.value ? lg : atLeastMd.value ? md : 0,
        height: shortHeight.value ? 0 : ShortHeightPx,
        pointer: pointer.value,
      },
      scale.value,
    );
  });

  return {
    detected,
    effective: computed(() => resolveDeviceClass(detected.value, targets.value)),
    isShortHeight: computed(() => shortHeight.value),
    isCoarsePointer: computed(() => pointer.value === PointerType.Coarse),
  };
}

/**
 * Reports the device class and the declared class that serves it.
 *
 * @param options The app's scale and targets; omit to read what `provideDeviceTargets` supplied.
 * @remarks Throws without options and without a provider: the library has no default scale.
 */
export function useDeviceClass(options?: DeviceClassOptions): DeviceClassState {
  if (options) return createDeviceClass(options);
  const provided = inject(DeviceClassKey, null);
  if (!provided) {
    throw new Error(
      'useDeviceClass() without options must be used below provideDeviceTargets(); ' +
        'pass { scale } to use it standalone.',
    );
  }
  return provided;
}

/**
 * Declares the served classes once for the app and keeps `data-device-class` on `<html>` while mounted.
 *
 * @param targets The classes the product serves; empty serves the detected class.
 * @param scale The app's breakpoints, holding `md` and `lg`.
 * @remarks Call it once per document: a second provider fights the first over the attribute.
 */
export function provideDeviceTargets(
  targets: MaybeRefOrGetter<ReadonlyArray<DeviceClass> | undefined>,
  scale: MaybeRefOrGetter<DeviceScale>,
): DeviceClassState {
  const state = createDeviceClass({ scale, targets });
  provide(DeviceClassKey, state);

  let release: (() => void) | undefined;
  onClientReady(() => {
    const root = document.documentElement;
    const previous = root.getAttribute(DeviceClassAttribute);
    const stop = watch(state.effective, (value) => root.setAttribute(DeviceClassAttribute, value), { immediate: true });
    release = () => {
      stop();
      if (previous === null) root.removeAttribute(DeviceClassAttribute);
      else root.setAttribute(DeviceClassAttribute, previous);
    };
  });
  onScopeDispose(() => {
    release?.();
    release = undefined;
  });

  return state;
}
