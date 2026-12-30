import { inject, type ComputedRef, type InjectionKey, type Ref, type ShallowRef } from 'vue';
import type { MenuItemEntry } from '../menu/MenuItemRegistry';

/** Defines what `Menubar` shares with its menus: which one is open and how focus moves between them. */
export interface MenubarContextValue {
  /** The id of the open menu, or `null` if none. */
  readonly activeId: Ref<string | null>;
  readonly setActiveId: (id: string | null) => void;

  /** Adds a trigger; returns its removal. */
  readonly registerTrigger: (entry: MenuItemEntry) => () => void;

  /** Moves focus, and the open menu with it, on an inline arrow key; returns whether it was consumed. */
  readonly navigate: (fromId: string, event: KeyboardEvent) => boolean;
}

export const menubarContextKey: InjectionKey<MenubarContextValue> = Symbol('wod.menubar');

export function useMenubarContext(): MenubarContextValue {
  const context = inject(menubarContextKey, null);
  if (!context) throw new Error('Menubar.* must be used inside <Menubar>');
  return context;
}

/** Defines what `MenubarMenu` shares with its trigger and content. */
export interface MenubarMenuContextValue {
  readonly id: string;
  readonly open: ComputedRef<boolean>;
  readonly setOpen: (open: boolean) => void;

  /** The trigger element — the positioning anchor and the focus-return target. */
  readonly triggerEl: ShallowRef<HTMLElement | null>;
}

export const menubarMenuContextKey: InjectionKey<MenubarMenuContextValue> = Symbol('wod.menubarMenu');

export function useMenubarMenuContext(): MenubarMenuContextValue {
  const context = inject(menubarMenuContextKey, null);
  if (!context) throw new Error('MenubarTrigger / MenubarContent must be used inside <MenubarMenu>');
  return context;
}
