import { PointerKind, UrlExtensions } from '../../foundation/dom';

/** Extends `nav/` triggers with the reads they share; absent from the group barrel. */
export const NavExtensions = {
  /** @internal Selects a control that is inactive, natively or by ARIA. */
  InactiveSelector: ':disabled,[aria-disabled="true"],[data-disabled]',

  /** Checks for a control that may not open a menu or take roving focus; a missing one counts as disabled. */
  isDisabled(node: HTMLElement | null): boolean {
    return !node || node.matches(NavExtensions.InactiveSelector);
  },

  /** Checks for a pointer that can rest on a trigger; a finger only enters one to tap it, and its click follows. */
  canHover(event: PointerEvent): boolean {
    return event.pointerType !== PointerKind.Touch;
  },

  /** Checks a link's `href`; without a usable one the key is left out, so a slotted router link keeps its own. */
  withSafeHref(attrs: Readonly<Record<string, unknown>>): Record<string, unknown> {
    const { href, ...others } = attrs;
    const safeHref = UrlExtensions.safeNavigation(href);
    return safeHref === undefined ? others : { ...others, href: safeHref };
  },
} as const;
