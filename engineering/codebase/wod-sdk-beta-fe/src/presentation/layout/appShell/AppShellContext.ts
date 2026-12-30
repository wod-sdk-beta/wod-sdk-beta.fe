import { inject, type ComputedRef, type InjectionKey, type Ref } from 'vue';
import type { Breakpoint } from '../../../foundation/device';
import type { AppShellScroll } from './AppShellScroll';

/** Defines the state an `AppShell` shares with its regions. */
export interface AppShellContextValue {
  /** The sidebar column width, any CSS length. */
  readonly sidebarWidth: ComputedRef<string>;

  /** The aside rail width, any CSS length. */
  readonly asideWidth: ComputedRef<string>;

  /** The breakpoint the sidebar collapses below. */
  readonly sidebarBreakpoint: ComputedRef<Breakpoint>;

  /** The resolved mobile-sidebar open state. Writable: an assignment routes through `setSidebarOpen`. */
  readonly isSidebarOpen: Ref<boolean>;

  /** Requests the next mobile-sidebar open state. */
  readonly setSidebarOpen: (open: boolean) => void;

  /** Whether the sidebar is a drawer: below `sidebarBreakpoint`, or at any width when the prop says so. */
  readonly isSidebarCollapsed: ComputedRef<boolean>;

  /** Whether the aside renders nothing: below `asideBreakpoint`. */
  readonly isAsideHidden: ComputedRef<boolean>;

  /** What scrolls; the regions size and pin themselves by it. */
  readonly scroll: ComputedRef<AppShellScroll>;

  /** Publishes the header's height, any CSS length, to the rails that pin under it; `null` withdraws it. */
  readonly setHeaderHeight: (height: string | null) => void;
}

export const appShellContextKey: InjectionKey<AppShellContextValue> = Symbol('wod.appShell');

/** Injects the enclosing `AppShell`'s state; throws outside one. */
export function useAppShell(): AppShellContextValue {
  const context = inject(appShellContextKey, null);
  if (!context) throw new Error('AppShell parts must be used inside <AppShell>');
  return context;
}
