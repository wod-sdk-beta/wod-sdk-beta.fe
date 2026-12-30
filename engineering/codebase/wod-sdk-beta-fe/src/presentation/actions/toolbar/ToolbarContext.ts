import { inject, type InjectionKey } from 'vue';
import type { Orientation } from '../../../foundation/styles';

/** Defines what a `Toolbar` shares with its parts. */
export interface ToolbarContextValue {
  /** The toolbar's layout axis. Live getter — read it, don't destructure it. */
  readonly orientation: Orientation;
}

/** Identifies the context of the surrounding `Toolbar`. */
export const ToolbarKey: InjectionKey<ToolbarContextValue> = Symbol('wod.toolbar');

/** Reads the surrounding `Toolbar`. Throws outside one — the parts are not standalone. */
export function useToolbarContext(): ToolbarContextValue {
  const context = inject(ToolbarKey, null);
  if (!context) throw new Error('Toolbar parts must be used inside <Toolbar>');
  return context;
}
