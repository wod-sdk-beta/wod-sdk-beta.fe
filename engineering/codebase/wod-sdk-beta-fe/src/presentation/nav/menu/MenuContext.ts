import { inject, type InjectionKey, type Ref, type ShallowRef } from 'vue';
import type { MenuWalk } from './UseMenuWalk';
import type { OpenSubmenu } from './UseOpenSubmenu';

/** Defines what a menu surface shares with its rows. */
export interface MenuContextValue
  extends
    Pick<MenuWalk, 'registerItem' | 'navigate' | 'focusSurface'>,
    Pick<OpenSubmenu, 'trackSubmenu' | 'untrackSubmenu' | 'hoverItem' | 'holdSubmenu'> {
  /** Whether the surface is open; false while its exit plays. */
  readonly isOpen: Readonly<Ref<boolean>>;

  /** Closes the whole menu tree after a selection. */
  readonly close: () => void;
}

export const MenuKey: InjectionKey<MenuContextValue> = Symbol('wod.menu');

export function useMenuContext(): MenuContextValue {
  const context = inject(MenuKey, null);
  if (!context) {
    throw new Error('Menu rows, groups, labels and separators must be used inside <Menu>');
  }
  return context;
}

/** Defines what a root menu shares with every submenu surface below it. */
export interface MenuTreeContextValue {
  /** Closes the root menu, which unmounts every submenu below it. */
  readonly closeTree: () => void;

  /** Whether a node sits inside the root anchor or any mounted surface of the tree. */
  readonly contains: (node: Node | null) => boolean;

  /** Registers one surface of the tree; returns the unregister. */
  readonly registerSurface: (surface: () => HTMLElement | null) => () => void;
}

export const MenuTreeKey: InjectionKey<MenuTreeContextValue> = Symbol('wod.menuTree');

/** Defines how a submenu was opened — a keyboard open moves focus into it, a pointer open does not. */
export const MenuSubOpenReason = {
  /** Refers to an open from Enter, Space or the inline-end arrow key. */
  Keyboard: 'keyboard',
  /** Refers to an open from hover or a click. */
  Pointer: 'pointer',
} as const;

export type MenuSubOpenReason = (typeof MenuSubOpenReason)[keyof typeof MenuSubOpenReason];

/** Defines what `MenuSub` shares with its `MenuSubTrigger` and `MenuSubContent`. */
export interface MenuSubContextValue {
  readonly id: string;

  /** The resolved open state. */
  readonly open: Ref<boolean>;

  /** Requests the next open state; `reason` records how an open started. */
  readonly setOpen: (open: boolean, reason?: MenuSubOpenReason) => void;

  /** How the current open started; a plain box, since nothing renders it. */
  readonly openReason: { current: MenuSubOpenReason };

  /** The trigger row — the positioning anchor and the focus-return target. */
  readonly triggerEl: ShallowRef<HTMLElement | null>;

  /** The trigger row's id, which names the submenu surface. */
  readonly triggerId: string;

  /** The submenu surface's id, which the trigger's `aria-controls` points at. */
  readonly contentId: string;
}

/** Carries the enclosing `MenuSub`; every `Menu` resets it, so a menu nested without one stays a root. */
export const MenuSubKey: InjectionKey<MenuSubContextValue | null> = Symbol('wod.menuSub');

export function useMenuSubContext(): MenuSubContextValue {
  const context = inject(MenuSubKey, null);
  if (!context) throw new Error('MenuSubTrigger / MenuSubContent must be used inside <MenuSub>');
  return context;
}

/** Defines what `MenuRadioGroup` shares with its `MenuRadioItem` rows. */
export interface MenuRadioGroupContextValue {
  /** The selected value, or `null` when none is selected. */
  readonly value: Readonly<Ref<string | null>>;

  /** Requests a selection. */
  readonly select: (value: string) => void;

  /** Whether the whole group is disabled. */
  readonly isDisabled: Readonly<Ref<boolean>>;
}

export const MenuRadioGroupKey: InjectionKey<MenuRadioGroupContextValue> = Symbol('wod.menuRadioGroup');

export function useMenuRadioGroupContext(): MenuRadioGroupContextValue {
  const context = inject(MenuRadioGroupKey, null);
  if (!context) throw new Error('MenuRadioItem must be used inside <MenuRadioGroup>');
  return context;
}
