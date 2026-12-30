import { computed, onScopeDispose, type Ref } from 'vue';
import type { QueryClient } from '@tanstack/vue-query';

import type { RequestSnapshot } from '../../../foundation/http/RequestScope';

import type { UseAppMutationReturn } from './hooks/UseAppMutation';
import { queryScope } from './QueryLifetime';
import { queryOutcome, toApiFailure } from './QueryOutcome';

/** What a mutation runs with: the caller's variables and the session the call belongs to. */
export interface SessionMutationInput<TVars> {
  readonly vars: TVars;
  readonly origin: RequestSnapshot;
}

/** The members of a TanStack mutation the house slice comes from. */
interface SessionMutation<TData, TVars> {
  readonly mutate: (input: SessionMutationInput<TVars>) => void;
  readonly mutateAsync: (input: SessionMutationInput<TVars>) => Promise<TData>;
  readonly data: Ref<TData | undefined>;
  readonly isPending: Ref<boolean>;
  readonly error: Ref<Error | null>;
  readonly reset: () => void;
}

/** Binds each call to the session it was made in, clears the state on a session change and names the slice. */
export function sessionMutationReturn<TData, TVars>(
  client: QueryClient,
  mutation: SessionMutation<TData, TVars>,
): UseAppMutationReturn<TData, TVars> {
  const scope = queryScope(client);
  onScopeDispose(scope.subscribe(mutation.reset));
  return {
    mutate: (vars) => mutation.mutate({ vars, origin: scope.capture() }),
    mutateAsync: (vars) => queryOutcome(() => mutation.mutateAsync({ vars, origin: scope.capture() })),
    data: mutation.data,
    isPending: mutation.isPending,
    error: computed(() => (mutation.error.value ? toApiFailure(mutation.error.value) : null)),
    reset: mutation.reset,
  };
}
