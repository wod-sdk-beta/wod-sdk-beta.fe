import { computed, type ComputedRef } from 'vue';
import { useId } from '../../foundation/identifiers';

/** What a choice field (checkbox, radio, switch, choice card) tells {@link useChoiceNames} about itself. */
export interface ChoiceNamesOptions {
  /** The field's fallthrough attributes: a caller's `aria-label`, `aria-labelledby` and `aria-describedby`. */
  readonly attrs: Record<string, unknown>;
  /** Whether a label renders. */
  readonly hasLabel: () => boolean;
  /** Whether a description renders. */
  readonly hasDescription: () => boolean;
  /** The surrounding `Field`'s `aria-labelledby`, when the control keeps it: a label wrapped around the control. */
  readonly inheritedLabelledBy?: () => string | undefined;
  /** The surrounding `Field`'s `aria-describedby`, for a control that replaces it rather than merging it. */
  readonly inheritedDescribedBy?: () => string | undefined;
}

/** The ids and attributes {@link useChoiceNames} hands a choice field. */
export interface ChoiceNames {
  /** The id of the label text element. */
  readonly labelId: string;
  /** The id of the description element. */
  readonly descriptionId: string;
  /**
   * The ARIA attributes to bind on the control, after the caller's. Empty without a description: the wrapping
   * `<label for>` already names the control by its label alone then.
   */
  readonly ariaAttrs: ComputedRef<Record<string, string>>;
}

const join = (...ids: ReadonlyArray<unknown>): string | undefined =>
  ids.filter((id): id is string => typeof id === 'string' && id !== '').join(' ') || undefined;

/**
 * Names a choice control by its label text alone and describes it by its description. The wrapping `<label>` stays the
 * click target and reads label plus description as one name, so a described control carries its own `aria-labelledby`
 * (the label text element) and `aria-describedby` (the description, the caller's ids, then the surrounding field's).
 * A caller's `aria-label` or `aria-labelledby` keeps the name.
 */
export function useChoiceNames(options: ChoiceNamesOptions): ChoiceNames {
  const base = useId();
  const labelId = `${base}-label`;
  const descriptionId = `${base}-description`;
  const ariaAttrs = computed(() => {
    const aria: Record<string, string> = {};
    if (!options.hasDescription()) return aria;
    const describedBy = join(descriptionId, options.attrs['aria-describedby'], options.inheritedDescribedBy?.());
    if (describedBy) aria['aria-describedby'] = describedBy;
    const callerName = options.attrs['aria-labelledby'] ?? options.attrs['aria-label'];
    if (callerName === undefined && options.hasLabel()) {
      aria['aria-labelledby'] = join(options.inheritedLabelledBy?.(), labelId) ?? labelId;
    }
    return aria;
  });
  return { labelId, descriptionId, ariaAttrs };
}
