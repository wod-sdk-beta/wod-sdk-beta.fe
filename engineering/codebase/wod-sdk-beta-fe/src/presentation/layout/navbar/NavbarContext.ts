import { inject, type ComputedRef, type InjectionKey } from 'vue';
import type { Orientation } from '../../../foundation/styles';

/** Defines what a `Navbar` shares with the navigation items inside it. */
export interface NavbarContext {
  /** Which way the bar runs; a `NavItem` sizes to its label in a top bar and fills the row in a rail. */
  readonly orientation: ComputedRef<Orientation>;
}

export const navbarContextKey: InjectionKey<NavbarContext> = Symbol('wod.navbar');

/** Marks a subtree that already is the page's banner, where a `Navbar` renders a plain row. */
export const bannerHostKey: InjectionKey<true> = Symbol('wod.bannerHost');

/** Injects the nearest `Navbar`'s state, or `null` outside one. */
export function useNavbar(): NavbarContext | null {
  return inject(navbarContextKey, null);
}
