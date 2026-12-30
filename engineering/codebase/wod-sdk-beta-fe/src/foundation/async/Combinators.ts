// Two combinators the platform lacks: run tasks in order, and keep only the fulfilled values.

/**
 * Runs `tasks` one at a time, in order, and stops at the first failure.
 * @remarks Use `mapLimit(tasks, 1, …)` when every task must run whatever the others do.
 */
export async function sequential<T>(tasks: Iterable<() => PromiseLike<T> | T>): Promise<Array<T>> {
  const results: Array<T> = [];
  // Serial by construction — the `await` inside the loop IS the feature, not an oversight.
  for (const task of tasks) results.push(await task());
  return results;
}

/** Resolves the values of the fulfilled promises in input order and drops the rejections; never rejects. */
export async function allSettledValues<T>(promises: Iterable<PromiseLike<T>>): Promise<Array<T>> {
  const results = await Promise.allSettled([...promises]);
  // `flatMap` over the union narrows without a type predicate, which `filter` would need.
  return results.flatMap((result) => (result.status === 'fulfilled' ? [result.value] : []));
}
