import { computed, type ComputedRef } from 'vue';
import { useLink } from 'vue-router';

import type { AppNavLinkProps } from '../appNavLink/AppNavLink.vue';
import { prefetchProps, type PrefetchProps } from './UsePrefetch';

/** Defines what an app link adds to a `<RouterLink>`. */
interface AppLinkState {
  /** Whether the route shown is the link's own, or below it unless `isExact`. */
  readonly isActive: ComputedRef<boolean>;

  /** The listeners that warm the page on hover and focus, when the link names one. */
  readonly intent: ComputedRef<PrefetchProps | undefined>;
}

/** @internal Reads a link's active state and its prefetch listeners off its props. */
export function useAppLink(props: AppNavLinkProps): AppLinkState {
  const link = useLink({ to: computed(() => props.to), replace: computed(() => props.replace) });
  return {
    isActive: computed(() => (props.isExact ? link.isExactActive.value : link.isActive.value)),
    intent: computed(() => (props.prefetch ? prefetchProps(props.prefetch) : undefined)),
  };
}
