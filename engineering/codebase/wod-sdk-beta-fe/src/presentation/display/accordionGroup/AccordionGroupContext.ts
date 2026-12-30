import { inject, type InjectionKey } from 'vue';

/** Defines the open set a disclosure group shares with its items. */
export interface AccordionGroupContextValue {
  /** Checks whether the item of this `value` is open. */
  readonly isOpen: (value: string) => boolean;

  /** Opens or closes the item of this `value`. */
  readonly toggle: (value: string) => void;

  /** Whether the whole group is disabled; a live getter. */
  readonly disabled: boolean;
}

export const AccordionGroupKey: InjectionKey<AccordionGroupContextValue> = Symbol('wod.accordion');

/** Reads the surrounding group and throws outside one. */
export function useAccordionContext(): AccordionGroupContextValue {
  const context = inject(AccordionGroupKey, null);
  if (!context) throw new Error('AccordionGroup.* must be used inside <AccordionGroup>');
  return context;
}

/** Defines the state an accordion item shares with its header and panel; every member is a live read. */
export interface AccordionGroupItemContextValue {
  readonly value: string;
  readonly open: boolean;
  readonly contentId: string;
  readonly triggerId: string;
  readonly disabled: boolean;
}

export const AccordionGroupItemKey: InjectionKey<AccordionGroupItemContextValue> = Symbol('wod.accordionItem');

/** Reads the surrounding item and throws outside one. */
export function useAccordionItemContext(): AccordionGroupItemContextValue {
  const context = inject(AccordionGroupItemKey, null);
  if (!context)
    throw new Error('AccordionGroupTrigger / AccordionGroupContent must be used inside <AccordionGroupItem>');
  return context;
}
