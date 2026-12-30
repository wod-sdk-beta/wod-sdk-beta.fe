import { computed, inject, provide, toValue, type ComputedRef, type InjectionKey, type MaybeRefOrGetter } from 'vue';

/** Defines the reading direction of a subtree. */
export const Direction = {
  /** Refers to left-to-right reading order. */
  Ltr: 'ltr',
  /** Refers to right-to-left reading order. */
  Rtl: 'rtl',
} as const;

export type Direction = (typeof Direction)[keyof typeof Direction];

/** A `ComputedRef`, so a `dir` change reaches every consumer. */
export const DirectionKey: InjectionKey<ComputedRef<Direction>> = Symbol('wod.direction');

/** The provider half — used by `DirectionProvider`, and by any component that owns a direction. */
export function provideDirection(dir: MaybeRefOrGetter<Direction>): ComputedRef<Direction> {
  const direction = computed(() => toValue(dir));
  provide(DirectionKey, direction);
  return direction;
}

/** Reads the surrounding reading direction, `ltr` without a provider. */
export function useDirection(): ComputedRef<Direction> {
  return inject(DirectionKey, () => computed<Direction>(() => Direction.Ltr), true);
}
