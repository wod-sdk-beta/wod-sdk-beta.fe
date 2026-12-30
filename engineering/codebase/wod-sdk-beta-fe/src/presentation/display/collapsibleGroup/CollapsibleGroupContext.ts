import { inject, type InjectionKey } from 'vue';

/** Defines the open state a disclosure shares with its trigger and content. */
export interface CollapsibleGroupContextValue {
  /** The open state; a live getter, so read it and never destructure it. */
  readonly open: boolean;

  /** Requests the next open state. */
  readonly setOpen: (open: boolean) => void;

  /** The id of the content pane, which the trigger names in `aria-controls`. */
  readonly contentId: string;

  /** The id of the trigger, which the content pane names in `aria-labelledby`. */
  readonly triggerId: string;

  /** Whether the trigger is disabled; a live getter. */
  readonly disabled: boolean;
}

export const CollapsibleGroupKey: InjectionKey<CollapsibleGroupContextValue> = Symbol('wod.collapsible');

/** Reads the surrounding disclosure and throws outside one, as the parts do not stand alone. */
export function useCollapsibleContext(): CollapsibleGroupContextValue {
  const context = inject(CollapsibleGroupKey, null);
  if (!context) throw new Error('CollapsibleGroup.* must be used inside <CollapsibleGroup>');
  return context;
}
