import { computed, type ComputedRef, type Ref } from 'vue';

import type { ApiFailure } from '../../../foundation/http';

import { toApiFailure } from './QueryOutcome';

/** Defines what every read hook returns beside its data: the load flags, the failure and a refetch. */
export interface AppReadState {
  /** True while any request of this read is in flight. */
  readonly isFetching: Ref<boolean>;

  /** True while there is nothing to show yet and the first fetch is in flight — the skeleton state. */
  readonly isFirstLoad: Ref<boolean>;

  /** True while data is showing and it is being read again, or a new key loads behind the previous key's data. */
  readonly isRefreshing: Ref<boolean>;

  /** The failure coerced to `ApiFailure`, or `null`. */
  readonly error: ComputedRef<ApiFailure | null>;

  /** Reads again. */
  readonly refetch: () => unknown;
}

/** The members of a TanStack observer a read state comes from. */
interface ReadObserver {
  readonly isFetching: Ref<boolean>;
  readonly isLoading: Ref<boolean>;
  readonly isRefetching: Ref<boolean>;
  readonly error: Ref<Error | null>;
  readonly refetch: () => unknown;
}

/** Names a TanStack observer's state the house way, once for every read hook. */
export function appReadState(query: ReadObserver): AppReadState {
  return {
    isFetching: query.isFetching,
    isFirstLoad: query.isLoading,
    isRefreshing: query.isRefetching,
    error: computed(() => (query.error.value ? toApiFailure(query.error.value) : null)),
    refetch: query.refetch,
  };
}
