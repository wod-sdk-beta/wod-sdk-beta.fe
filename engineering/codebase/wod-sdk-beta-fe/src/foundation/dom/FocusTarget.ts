/** Marks an element script focuses that is no control, such as `main`; `index.css` draws no ring. */
export const FocusTargetAttribute = 'data-focus-target';

/**
 * Focuses an element that is no Tab stop, without scrolling, and marks it.
 *
 * @returns Whether the element now holds focus.
 */
export function focusTarget(element: HTMLElement): boolean {
  if (!element.hasAttribute('tabindex')) element.tabIndex = -1;
  element.setAttribute(FocusTargetAttribute, '');
  element.focus({ preventScroll: true });
  return element.ownerDocument.activeElement === element;
}
