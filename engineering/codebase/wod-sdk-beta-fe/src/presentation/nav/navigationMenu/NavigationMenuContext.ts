import { inject, type ComputedRef, type InjectionKey, type Ref, type ShallowRef } from 'vue';

/** Defines what `NavigationMenu` shares with its items: whose panel is open. */
export interface NavigationMenuContextValue {
  /** The value of the item whose panel is open, or `null` if none. */
  readonly activeId: Ref<string | null>;
  readonly setActiveId: (id: string | null) => void;
}

export const navigationMenuContextKey: InjectionKey<NavigationMenuContextValue> = Symbol('wod.navigationMenu');

export function useNavigationMenuContext(): NavigationMenuContextValue {
  const context = inject(navigationMenuContextKey, null);
  if (!context) throw new Error('NavigationMenu.* must be used inside <NavigationMenu>');
  return context;
}

/** Defines what `NavigationMenuItem` shares with its trigger and content. */
export interface NavigationMenuItemContextValue {
  readonly value: string;
  readonly open: ComputedRef<boolean>;

  /** The trigger element — the positioning anchor and the focus-return target. */
  readonly triggerEl: ShallowRef<HTMLElement | null>;
  readonly contentId: string;
  readonly triggerId: string;
}

export const navigationMenuItemContextKey: InjectionKey<NavigationMenuItemContextValue> =
  Symbol('wod.navigationMenuItem');

export function useNavigationMenuItemContext(): NavigationMenuItemContextValue {
  const context = inject(navigationMenuItemContextKey, null);
  if (!context) {
    throw new Error('NavigationMenuTrigger / NavigationMenuContent must be used inside <NavigationMenuItem>');
  }
  return context;
}
