import type { ComputedRef, Ref } from 'vue';
import { useMutation, useQueryClient, type QueryClient, type QueryKey } from '@tanstack/vue-query';

import type { ApiFailure } from '../../../../foundation/http';
import type { Result } from '../../../../foundation/results';

import type { AppQueryMeta } from '../CreateQueryClient';
import { assertQueryCurrent, withinQueryScope } from '../QueryLifetime';
import { resolveQueryResult } from '../QueryOutcome';
import { sessionMutationReturn, type SessionMutationInput } from '../SessionMutation';

/** Defines options for `useAppMutation`. */
export interface UseAppMutationOptions<TData, TVars> {
  /** Performs the mutation against the backend. */
  readonly mutationFn: (vars: TVars, context: { readonly signal: AbortSignal }) => Promise<Result<TData, ApiFailure>>;

  /** Query keys to invalidate on success — derived from the vars and the server's returned value. */
  readonly invalidates?: (vars: TVars, data: TData) => ReadonlyArray<QueryKey>;

  /** Reconciles the cache from the server's confirmed result (e.g. `setQueryData`) after invalidation. */
  readonly onConfirmed?: (data: TData, vars: TVars, queryClient: QueryClient) => void;

  /** Metadata for the global `onError` seam — `suppressGlobalError: true` keeps this mutation's failures out. */
  readonly meta?: AppQueryMeta;
}

/** Represents a mutation's slice — state as refs, commands as plain functions. */
export interface UseAppMutationReturn<TData, TVars> {
  /** Fires the mutation, fire-and-forget. */
  readonly mutate: (vars: TVars) => void;

  /** Fires the mutation and resolves with its result. */
  readonly mutateAsync: (vars: TVars) => Promise<Result<TData, ApiFailure>>;

  /** The last successful result. */
  readonly data: Ref<TData | undefined>;

  /** True from the call until the write and what follows it have settled. */
  readonly isPending: Ref<boolean>;

  /** The failure coerced to `ApiFailure`, or `null`. */
  readonly error: ComputedRef<ApiFailure | null>;

  /** Clears the mutation back to idle. */
  readonly reset: () => void;
}

/** A mutation that reconciles the cache only from the confirmed result, with no optimistic update. */
export function useAppMutation<TData, TVars>({
  mutationFn,
  invalidates,
  onConfirmed,
  meta,
}: UseAppMutationOptions<TData, TVars>): UseAppMutationReturn<TData, TVars> {
  const queryClient = useQueryClient();

  const mutation = useMutation<TData, Error, SessionMutationInput<TVars>>({
    mutationFn: ({ vars, origin }) =>
      withinQueryScope(origin, () => resolveQueryResult(mutationFn(vars, { signal: origin.signal }))),
    meta,
    onSuccess: async (data, { vars, origin }) => {
      assertQueryCurrent(origin);
      const keys = invalidates?.(vars, data) ?? [];
      await Promise.all(keys.map((queryKey) => queryClient.invalidateQueries({ queryKey })));
      assertQueryCurrent(origin);
      onConfirmed?.(data, vars, queryClient);
    },
  });

  return sessionMutationReturn(queryClient, mutation);
}
