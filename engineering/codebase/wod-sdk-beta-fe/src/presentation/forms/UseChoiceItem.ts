import { computed, provide, proxyRefs, useTemplateRef } from 'vue';
import { AriaAttribute, useHasSlot } from '../../foundation/dom';
import { useId } from '../../foundation/identifiers';
import { FormControlKey, useFormControl } from '../../foundation/primitives';
import { useRootAttrs } from '../../foundation/styles';
import { joinIds } from './UseFieldControl';
import { useFieldLocks } from './UseFieldWiring';

/** Defines what a choice item reads from the `RadioGroup` or `CheckboxGroup` around it. */
export interface ChoiceItemGroup {
  readonly isSelected: (value: string | undefined) => boolean;
  /** Picks a radio, or toggles a checkbox. */
  readonly pick: (value: string | undefined) => void;
  /** The name the items submit under; without one an item keeps its own. */
  readonly name: () => string | undefined;
  /** The id of the form the items submit with; without one it is the form around them. */
  readonly form: () => string | undefined;
  readonly isDisabled: () => boolean | undefined;
  readonly isReadOnly: () => boolean;
  readonly isInvalid: () => boolean;
  readonly isRequired?: () => boolean | undefined;
}

/** Defines the props {@link useChoiceItem} reads; each flag needs an `undefined` default. */
export interface ChoiceItemProps {
  readonly id?: string;
  readonly value?: string;
  readonly label?: string | number;
  readonly description?: string | number;
  readonly isDisabled?: boolean;
  readonly isReadOnly?: boolean;
  readonly isRequired?: boolean;
}

/** Defines how a choice item is set up. */
export interface ChoiceItemOptions<TProps> {
  /** The surrounding group, or `null` for an item on its own. */
  readonly group?: ChoiceItemGroup | null;
  /** The item's own props beside its texts, which stay out of the inner input's. */
  readonly omit: ReadonlyArray<keyof TProps>;
}

const isFilled = (text: string | number | undefined): boolean => text !== undefined && text !== '';

/** Wires a choice item's ids, group, name and ARIA, as live getters; the template names its input `ref="inner"`. */
export function useChoiceItem<TProps extends ChoiceItemProps>(props: TProps, options: ChoiceItemOptions<TProps>) {
  const group = options.group ?? null;
  const field = useFormControl();
  const locks = useFieldLocks(props);
  const { rest } = useRootAttrs();
  const generated = useId();
  const labelId = `${generated}-label`;
  const descriptionId = `${generated}-description`;
  const hasLabelSlot = useHasSlot('label');
  const hasDescriptionSlot = useHasSlot('description');
  const hasLabel = computed(() => isFilled(props.label) || hasLabelSlot.value);
  const hasDescription = computed(() => isFilled(props.description) || hasDescriptionSlot.value);
  /* Inside a group the group owns the field's id, so each item takes its own. */
  const inputId = computed(() => props.id ?? (group ? generated : (field?.id ?? generated)));
  /* An item adds its lock to its group's and cannot undo it; on its own it falls back to the field. */
  const isDisabled = computed(() => (group ? locks.isDisabled || Boolean(group.isDisabled()) : locks.isDisabled));
  const isReadOnly = computed(() => (group ? Boolean(props.isReadOnly || group.isReadOnly()) : locks.isReadOnly));

  if (group) {
    /* The items take the group's flags and none of the field's ids, which belong to the group. */
    const noId = undefined as unknown as string;
    provide(FormControlKey, {
      id: noId,
      labelId: noId,
      helperId: noId,
      errorId: noId,
      get isDisabled() {
        return isDisabled.value;
      },
      get isReadOnly() {
        return isReadOnly.value;
      },
      get isRequired() {
        return props.isRequired ?? group.isRequired?.() ?? false;
      },
      get isInvalid() {
        return group.isInvalid();
      },
      registerChrome: () => () => undefined,
    });
  }

  /* The label text alone names the control and the description describes it; the `<label>` stays the click target. */
  const ariaAttrs = computed(() => {
    const aria: Record<string, string | undefined> = {};
    /* With an id of its own the inner input would take the field's label alone, in place of the row's. */
    const hasOwnId = !group && Boolean(field?.id) && inputId.value !== field?.id;
    if (!hasDescription.value && !hasOwnId) return aria;
    if (hasDescription.value) {
      aria[AriaAttribute.DescribedBy] = joinIds(descriptionId, rest.value[AriaAttribute.DescribedBy] as string);
    }
    const callerName = rest.value[AriaAttribute.LabelledBy] ?? rest.value[AriaAttribute.Label];
    if (callerName === undefined && hasLabel.value) {
      const fieldLabel = group || !hasDescription.value ? undefined : field?.labelledBy;
      aria[AriaAttribute.LabelledBy] = joinIds(fieldLabel, labelId);
    }
    return aria;
  });

  const groupAttrs = computed(() =>
    group
      ? {
          modelValue: group.isSelected(props.value),
          name: group.name() ?? (rest.value.name as string | undefined),
          form: (rest.value.form as string | undefined) ?? group.form(),
          isDisabled: isDisabled.value,
          isReadOnly: isReadOnly.value,
        }
      : {},
  );

  const inputAttrs = computed(() => {
    const own = { ...props } as Record<string, unknown>;
    for (const key of [...options.omit, 'label', 'description', 'value']) delete own[key as string];
    return {
      ...own,
      ...rest.value,
      ...ariaAttrs.value,
      ...groupAttrs.value,
      id: inputId.value,
      /* Left out while unset, so a checkbox or radio keeps the native `on`. */
      ...(props.value === undefined ? {} : { value: props.value }),
    };
  });

  const inner = useTemplateRef<{ el: HTMLInputElement | null }>('inner');

  /** Reports the pick to the group, unless the item may not change. */
  function onChange(event: Event): void {
    if (event.defaultPrevented || isDisabled.value || isReadOnly.value) return;
    group?.pick(props.value);
  }

  return proxyRefs({
    inputId,
    labelId,
    descriptionId,
    hasDescription,
    isReadOnly,
    inputAttrs,
    /** The inner `<input>`. */
    el: computed(() => inner.value?.el ?? null),
    onChange,
  });
}
