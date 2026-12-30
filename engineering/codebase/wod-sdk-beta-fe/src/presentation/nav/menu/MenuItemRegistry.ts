import { DomOrderExtensions } from '../../../foundation/dom';
import { MenuEdge } from './MenuEdge';

/** Defines one registered menu item, read live: a menu row or a menu-bar trigger. */
export interface MenuItemEntry {
  readonly id: string;
  readonly el: () => HTMLElement | null;
  readonly isDisabled: () => boolean;
}

/** Defines where a walk goes: one step on, one step back, or to an end. */
export type MenuWalkTarget = MenuEdge | 1 | -1;

/** Defines the items of one menu surface or menu bar. */
export interface MenuItemRegistry {
  /** Adds an item; returns its removal. */
  readonly register: (entry: MenuItemEntry) => () => void;

  /** Returns the items in document order. */
  readonly inOrder: () => Array<MenuItemEntry>;

  /** Returns the enabled item a walk from `fromId` lands on, wrapping at the ends. */
  readonly find: (target: MenuWalkTarget, fromId?: string) => MenuItemEntry | undefined;
}

/** Creates an empty registry; a keyed reorder needs no new registration. */
export function createMenuItemRegistry(): MenuItemRegistry {
  const entries: Array<MenuItemEntry> = [];

  function inOrder(): Array<MenuItemEntry> {
    return DomOrderExtensions.inDocumentOrder(entries, (entry) => entry.el());
  }

  function find(target: MenuWalkTarget, fromId?: string): MenuItemEntry | undefined {
    const ordered = inOrder();
    const step = target === 1 || target === MenuEdge.First ? 1 : -1;
    const from = typeof target === 'number' ? ordered.findIndex((entry) => entry.id === fromId) : -1;
    const start = from === -1 && step === -1 ? 0 : from;
    for (let distance = 1; distance <= ordered.length; distance += 1) {
      const entry = ordered[(start + step * distance + ordered.length * 2) % ordered.length];
      if (entry?.el() && !entry.isDisabled()) return entry;
    }
    return undefined;
  }

  return {
    register: (entry) => {
      entries.push(entry);
      return () => {
        const index = entries.indexOf(entry);
        if (index >= 0) entries.splice(index, 1);
      };
    },
    inOrder,
    find,
  };
}
