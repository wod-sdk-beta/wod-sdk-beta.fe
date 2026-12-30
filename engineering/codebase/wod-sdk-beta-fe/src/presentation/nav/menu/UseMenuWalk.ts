import type { MaybeRefOrGetter } from 'vue';
import { Key } from '../../../foundation/dom';
import { useLocale } from '../../../foundation/i18n';
import { useTypeahead } from '../../../foundation/selection';
import { OptionSearchExtensions } from '../../forms/OptionSearchExtensions';
import { MenuEdge } from './MenuEdge';
import { createMenuItemRegistry, type MenuItemEntry, type MenuWalkTarget } from './MenuItemRegistry';

/** @internal Where each walking key goes. */
const WalkKeys: ReadonlyMap<string, MenuWalkTarget> = new Map<string, MenuWalkTarget>([
  [Key.ArrowDown, 1],
  [Key.ArrowUp, -1],
  [Key.Home, MenuEdge.First],
  [Key.End, MenuEdge.Last],
]);

/** @internal The controls that keep their own typing. */
const TextEntrySelector = 'input,textarea,[contenteditable="true"]';

/** Defines what the row walk reads from its menu surface. */
export interface MenuWalkOptions {
  /** The rendered surface. */
  readonly surface: () => HTMLElement | null;

  readonly isOpen: MaybeRefOrGetter<boolean>;

  /** Called when the walk moved focus to a row. */
  readonly onRowFocus: (row: HTMLElement) => void;
}

/** Defines the keyboard walk over the rows of one menu surface. */
export interface MenuWalk {
  /** Adds a row; returns its removal. */
  readonly registerItem: (entry: MenuItemEntry) => () => void;

  /** Applies an arrow, Home or End key from a row; returns whether it was consumed. */
  readonly navigate: (fromId: string, event: KeyboardEvent) => boolean;

  /** Applies a typed letter; returns whether it was consumed. */
  readonly typeahead: (event: KeyboardEvent) => boolean;

  /** Focuses the first or the last enabled row, scrolling only the surface; returns whether there is one. */
  readonly focusEdge: (edge: MenuEdge) => boolean;

  /** Moves focus from a row back to the surface, so no row stays highlighted. */
  readonly focusSurface: () => void;
}

/** Owns the rows of one menu surface: their order, the arrow keys, typeahead and the highlight. */
export function useMenuWalk(options: MenuWalkOptions): MenuWalk {
  const items = createMenuItemRegistry();
  const locale = useLocale();

  function focusItem(entry: MenuItemEntry | undefined): void {
    const row = entry?.el();
    if (!row) return;
    row.focus();
    options.onRowFocus(row);
  }

  function navigate(fromId: string, event: KeyboardEvent): boolean {
    const target = WalkKeys.get(event.key);
    if (target === undefined) return false;
    event.preventDefault();
    focusItem(items.find(target, fromId));
    return true;
  }

  function focusEdge(edge: MenuEdge): boolean {
    const surface = options.surface();
    const row = items.find(edge)?.el();
    if (!surface || !row) return false;
    row.focus({ preventScroll: true });
    surface.scrollTop = edge === MenuEdge.First ? 0 : surface.scrollHeight;
    options.onRowFocus(row);
    return true;
  }

  function focusSurface(): void {
    const surface = options.surface();
    const active = surface?.ownerDocument.activeElement;
    if (surface && active && active !== surface && surface.contains(active)) surface.focus({ preventScroll: true });
  }

  const matcher = useTypeahead<MenuItemEntry>({
    items: items.inOrder,
    isEnabled: options.isOpen,
    getLabel: (entry) => entry.el()?.textContent?.trim() ?? '',
    normalize: (text) => OptionSearchExtensions.fold(text, locale.locale.value),
    isDisabled: (entry) => entry.isDisabled() || !entry.el()?.isConnected,
    getActiveIndex: () =>
      items.inOrder().findIndex((entry) => {
        const row = entry.el();
        return row !== null && row === row.ownerDocument.activeElement;
      }),
    onMatch: focusItem,
  });

  return {
    registerItem: items.register,
    navigate,
    typeahead: (event) => !(event.target as Element).closest(TextEntrySelector) && matcher.onKeydown(event),
    focusEdge,
    focusSurface,
  };
}
