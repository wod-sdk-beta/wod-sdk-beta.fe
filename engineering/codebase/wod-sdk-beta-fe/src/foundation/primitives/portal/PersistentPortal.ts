/** Marks the wrapper of a portal that stays usable while a modal is open. */
export const PersistentPortalAttribute = 'data-portal-persistent';

/** @internal Selects every persistent portal. */
const PersistentPortalSelector = `[${PersistentPortalAttribute}]`;

/** Returns the persistent portals mounted in the document. */
export function persistentPortals(document: Document): ReadonlyArray<HTMLElement> {
  return Array.from(document.querySelectorAll<HTMLElement>(PersistentPortalSelector));
}

/** Checks whether a node sits in a persistent portal. */
export function isInPersistentPortal(node: Node | null): boolean {
  const element = node && 'closest' in node ? (node as Element) : node?.parentElement;
  return Boolean(element?.closest(PersistentPortalSelector));
}
