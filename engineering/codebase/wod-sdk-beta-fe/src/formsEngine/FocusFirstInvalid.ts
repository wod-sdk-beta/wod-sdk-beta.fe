import { AriaAttribute, AttributeValue } from '../foundation/dom';

/* Focuses the first invalid control after a rejected submit, the same on every engine. */

/** Focuses the first invalid focusable control in `root` and returns it, or `null`. */
export function focusFirstInvalid(root: ParentNode | null | undefined): HTMLElement | null {
  if (!root) return null;
  for (const candidate of root.querySelectorAll<HTMLElement>('[aria-invalid="true"]')) {
    // Disabled controls (native or ARIA widget) never take focus — skip to the next invalid one.
    if (candidate.closest('[inert], [hidden], [aria-hidden="true"]')) continue;
    if (candidate.matches(':disabled') || candidate.getAttribute(AriaAttribute.Disabled) === AttributeValue.True)
      continue;
    // Focusable = in the tab order: native controls default 0; ARIA widgets need an explicit tabindex.
    if (candidate.tabIndex < 0) continue;
    candidate.focus();
    // `focus()` silently no-ops on undisplayed nodes — only a verified move counts.
    if (candidate.ownerDocument.activeElement === candidate) return candidate;
  }
  return null;
}
