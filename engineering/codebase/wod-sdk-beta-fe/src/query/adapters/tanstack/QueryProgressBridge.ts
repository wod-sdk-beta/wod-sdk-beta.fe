import { defineComponent, onScopeDispose, watch } from 'vue';
import { useIsFetching, useIsMutating } from '@tanstack/vue-query';

// A deep import: the `router` barrel would pull the optional vue-router peer into `/query`.
import { useNavigationProgress } from '../../../router/hooks/UseNavigationProgress';

/**
 * Drives the router's manual progress heartbeat while any query or mutation is in flight.
 * @remarks Call inside both a query client scope and a `<ProgressProvider>`.
 */
export function useQueryProgressBridge(): void {
  const fetching = useIsFetching();
  const mutating = useIsMutating();
  const { begin } = useNavigationProgress();

  let end: (() => void) | null = null;

  // Opens a busy span when work starts and closes it at zero; no browser global is touched.
  watch(
    () => fetching.value + mutating.value,
    (activity) => {
      if (activity > 0 && end === null) end = begin();
      else if (activity === 0 && end !== null) {
        end();
        end = null;
      }
    },
    { immediate: true },
  );

  // Close any still-open span when the bridge's scope is disposed mid-request.
  onScopeDispose(() => {
    end?.();
    end = null;
  });
}

/** The component form of `useQueryProgressBridge`, rendering nothing. */
export const QueryProgressBridge = defineComponent({
  name: 'QueryProgressBridge',
  setup() {
    useQueryProgressBridge();
    return () => null;
  },
});
