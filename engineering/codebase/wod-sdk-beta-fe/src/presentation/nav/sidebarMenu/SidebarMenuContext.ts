import { inject, type InjectionKey } from 'vue';

/** Defines the state a `SidebarMenu` shares with its items, groups and sections. */
export interface SidebarMenuContextValue {
  /** Whether the menu shows as an icon rail. A live getter: read it, never destructure it. */
  readonly isCollapsed: boolean;
}

export const SidebarMenuKey: InjectionKey<SidebarMenuContextValue> = Symbol('wod.sidebarMenu');

/** @internal The state outside a `SidebarMenu`, where the parts render expanded. */
const Standalone: SidebarMenuContextValue = { isCollapsed: false };

/** Injects the surrounding `SidebarMenu`'s state; outside one the parts render expanded. */
export function useSidebarMenuContext(): SidebarMenuContextValue {
  return inject(SidebarMenuKey, Standalone);
}
