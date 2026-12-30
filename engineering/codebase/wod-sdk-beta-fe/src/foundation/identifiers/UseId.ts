import { useId as useVueId } from 'vue';

/**
 * Returns Vue's `useId`, with an optional prefix that reads well in DevTools; call it in `setup()`.
 *
 * @remarks The id comes from the app's counter, so it is the same on server and client.
 */
export function useId(prefix?: string): string {
  const id = useVueId();
  return prefix ? `${id}-${prefix}` : id;
}
