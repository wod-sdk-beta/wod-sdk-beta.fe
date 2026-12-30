import { computed, toValue, type ComputedRef, type MaybeRefOrGetter } from 'vue';
import { AriaAttribute } from '../../foundation/dom';
import type { FieldControl } from './UseFieldControl';

/** Defines the attributes that name a panel. */
export interface PanelName {
  readonly [AriaAttribute.Label]: string | undefined;
  readonly [AriaAttribute.LabelledBy]: string | undefined;
}

/**
 * Names a picker's panel after its closed control.
 * @param control The picker's control, whose name is the panel's unless the closed control carries one.
 * @param closedControl The element of the closed control; `null` while the panel is closed.
 */
export function usePanelName(
  control: FieldControl,
  closedControl: MaybeRefOrGetter<HTMLElement | null>,
): ComputedRef<PanelName> {
  return computed(() => {
    const node = toValue(closedControl);
    const label = node?.getAttribute(AriaAttribute.Label) ?? undefined;
    const labelledBy = node?.getAttribute(AriaAttribute.LabelledBy) ?? undefined;
    return label || labelledBy
      ? { [AriaAttribute.Label]: label, [AriaAttribute.LabelledBy]: labelledBy }
      : { [AriaAttribute.Label]: control.ariaLabel, [AriaAttribute.LabelledBy]: control.labelledBy };
  });
}
