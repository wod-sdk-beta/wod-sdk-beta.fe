import type { ClassValue } from 'clsx';
import { computed, useAttrs, type ComputedRef } from 'vue';
import { cn } from '../Cn';

/** Defines the bindings a component with `inheritAttrs: false` makes from its fallthrough attributes. */
export interface RootAttrs {
  /** The `base` classes merged with the caller's `class`, which wins a conflict. */
  readonly classes: ComputedRef<string>;

  /** Every fallthrough attribute and listener except `class` and the owned keys. */
  readonly rest: ComputedRef<Record<string, unknown>>;
}

/**
 * Splits the calling component's fallthrough attributes into a merged `class` and everything else.
 * @param base - The component's own classes, read reactively.
 * @param owned - The attribute and listener keys the component binds itself, left out of `rest`.
 */
export function useRootAttrs(base?: () => ClassValue, owned: ReadonlyArray<string> = []): RootAttrs {
  const attrs = useAttrs();

  const classes = computed(() => cn(base?.(), attrs.class as ClassValue));

  const rest = computed(() => {
    // Keep this read: Vue tracks attrs on a property read only, so without one an empty bag never updates.
    void attrs.class;
    const others: Record<string, unknown> = { ...attrs };
    for (const key of ['class', ...owned]) delete others[key];
    return others;
  });

  return { classes, rest };
}
