import { inject, type ComputedRef, type InjectionKey, type ShallowRef } from 'vue';
import type { Placement } from '../../../foundation/primitives';
import type { OverlayContext } from '../../overlays/UseOverlayRoot';
import type { MenuEdge } from '../menu/MenuEdge';

/** Defines what `DropdownMenu` shares with its trigger and content. */
export interface DropdownMenuContextValue extends OverlayContext {
  /** The row that takes focus on open; the trigger sets it per gesture and a close resets it. */
  readonly openFocus: ShallowRef<MenuEdge>;

  readonly placement: ComputedRef<Placement>;
  readonly offset: ComputedRef<number>;
}

export const dropdownMenuContextKey: InjectionKey<DropdownMenuContextValue> = Symbol('wod.dropdownMenu');

export function useDropdownMenuContext(): DropdownMenuContextValue {
  const context = inject(dropdownMenuContextKey, null);
  if (!context) throw new Error('DropdownMenu.* must be used inside <DropdownMenu>');
  return context;
}
