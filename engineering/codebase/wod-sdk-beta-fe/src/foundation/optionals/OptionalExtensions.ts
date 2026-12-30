/** Optional value extensions — call as `OptionalExtensions.x(...)`. */

/** Returns `value` when `condition` is truthy, else `undefined`, so an attribute stays absent. */
function from<T>(condition: unknown, value: T): T | undefined {
  return condition ? value : undefined;
}

/** Groups the `Optional` factories. */
export const OptionalExtensions = {
  from,
} as const;
