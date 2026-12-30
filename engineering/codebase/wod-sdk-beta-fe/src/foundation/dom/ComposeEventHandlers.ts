/**
 * Chains the caller's handler before the component's own, which `preventDefault` skips.
 *
 * @param theirHandler The consumer's handler, run first.
 * @param ourHandler The component's handler, skipped once the event is prevented.
 */
export function composeEventHandlers<E extends Event>(
  theirHandler: ((event: E) => void) | undefined,
  ourHandler: (event: E) => void,
  { checkForDefaultPrevented = true }: { checkForDefaultPrevented?: boolean } = {},
): (event: E) => void {
  return (event) => {
    theirHandler?.(event);
    if (!checkForDefaultPrevented || !event.defaultPrevented) {
      ourHandler(event);
    }
  };
}
