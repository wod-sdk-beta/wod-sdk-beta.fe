/** Checks whether an element lays its content out right to left; false without an element or a window. */
export function isRightToLeft(node: Element | null | undefined): boolean {
  return node?.ownerDocument.defaultView?.getComputedStyle(node).direction === 'rtl';
}
