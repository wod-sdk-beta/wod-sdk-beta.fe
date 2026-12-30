import { PointerKind } from '../../../foundation/dom';

/** Extends menu rows with the pointer and focus reads every row kind shares. */
export const MenuExtensions = {
  /** @internal Selects the rows a walk may land on. */
  EnabledRowSelector: '[role^="menuitem"]:not([disabled]):not([aria-disabled="true"])',

  /** Checks for a mouse, the one pointer whose movement moves the highlight. */
  isMousePointer(event: PointerEvent): boolean {
    return event.pointerType === PointerKind.Mouse;
  },

  /** Focuses a row unless it already holds focus, without scrolling the page. */
  focusRow(row: HTMLElement | null): void {
    if (!row || row.ownerDocument.activeElement === row) return;

    row.focus({ preventScroll: true });
  },

  /** Focuses the first enabled row of a surface. */
  focusFirstRow(surface: HTMLElement | null): void {
    surface?.querySelector<HTMLElement>(MenuExtensions.EnabledRowSelector)?.focus();
  },
} as const;
