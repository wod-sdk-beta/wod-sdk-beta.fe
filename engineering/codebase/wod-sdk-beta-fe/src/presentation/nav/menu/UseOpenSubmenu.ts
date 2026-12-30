import { onScopeDispose } from 'vue';

/** @internal How long a hovered sibling row waits before closing an open submenu, in ms. */
const CloseDelayMs = 250;

/** Defines one open submenu, as its parent menu tracks it. */
export interface MenuSubmenuEntry {
  readonly id: string;

  /** The submenu's trigger row, which keeps the submenu open while it holds focus or the pointer. */
  readonly trigger: () => HTMLElement | null;

  /** Closes the submenu without moving focus. */
  readonly close: () => void;
}

/** Defines the one submenu a menu surface holds open. */
export interface OpenSubmenu {
  /** Takes a submenu that just opened, closing the sibling that was open before it. */
  readonly trackSubmenu: (entry: MenuSubmenuEntry) => void;

  /** Forgets a submenu that closed. */
  readonly untrackSubmenu: (id: string) => void;

  /** Records the pointer entering a row; `ownerSubmenuId` names the submenu that row opens, if any. */
  readonly hoverItem: (ownerSubmenuId: string | null) => void;

  /** Cancels a pending hover close: the pointer reached the open submenu. */
  readonly holdSubmenu: () => void;

  /** Closes the open submenu unless `row` is the one that opened it. */
  readonly closeUnlessOwner: (row: HTMLElement | null) => void;
}

/** Owns which submenu of a menu surface is open, so one sibling stays open at a time. */
export function useOpenSubmenu(): OpenSubmenu {
  let openSubmenu: MenuSubmenuEntry | null = null;
  let closeTimer: ReturnType<typeof setTimeout> | null = null;

  function holdSubmenu(): void {
    if (closeTimer !== null) clearTimeout(closeTimer);
    closeTimer = null;
  }

  function trackSubmenu(entry: MenuSubmenuEntry): void {
    holdSubmenu();
    const previous = openSubmenu;
    openSubmenu = entry;
    if (previous && previous.id !== entry.id) previous.close();
  }

  function untrackSubmenu(id: string): void {
    if (openSubmenu?.id !== id) return;
    holdSubmenu();
    openSubmenu = null;
  }

  function hoverItem(ownerSubmenuId: string | null): void {
    if (openSubmenu?.id === ownerSubmenuId) {
      holdSubmenu();
      return;
    }
    if (!openSubmenu || closeTimer !== null) return;
    const pending = openSubmenu;
    closeTimer = setTimeout(() => {
      closeTimer = null;
      if (openSubmenu === pending) pending.close();
    }, CloseDelayMs);
  }

  function closeUnlessOwner(row: HTMLElement | null): void {
    if (openSubmenu && (row === null || openSubmenu.trigger() !== row)) openSubmenu.close();
  }

  onScopeDispose(holdSubmenu);

  return { trackSubmenu, untrackSubmenu, hoverItem, holdSubmenu, closeUnlessOwner };
}
