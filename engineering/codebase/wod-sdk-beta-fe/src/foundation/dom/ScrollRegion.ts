/** Marks an element that scrolls in place of the window, whose scroll the router keeps. */
export const ScrollRegionAttribute = 'data-scroll-region';

/** Returns the marked scroll regions in document order, none without a document. */
export function findScrollRegions(root: ParentNode | undefined = globalThis.document): Array<HTMLElement> {
  if (!root) return [];
  return Array.from(root.querySelectorAll<HTMLElement>(`[${ScrollRegionAttribute}]`));
}
