<script lang="ts">
import { Orientation } from '../../../foundation/styles';
import type { NativeFieldsetAttributes } from '../NativeElementAttributes';

/** Defines props for the group of checkboxes. */
export interface CheckboxGroupProps extends /* @vue-ignore */ NativeFieldsetAttributes {
  /** The group's legend; the `label` slot replaces it. */
  readonly label?: string | number;

  /** The name every ticked box submits under. */
  readonly name?: string;

  /** The selected values, controlled: the `v-model` target. */
  readonly modelValue?: ReadonlyArray<string>;

  /** The initial values when uncontrolled. */
  readonly defaultValue?: ReadonlyArray<string>;

  /** The disabled state of every item. Default the surrounding field's. */
  readonly isDisabled?: boolean;

  /** Whether the selection is kept and changes are refused. Default the surrounding field's. */
  readonly isReadOnly?: boolean;

  /** The direction the items run in. Default `vertical`. */
  readonly orientation?: Orientation;

  /** The group's id. Default the surrounding field's. */
  readonly id?: string;
}
</script>

<script setup lang="ts">
import { computed, provide, useTemplateRef } from 'vue';
import type { ClassValue } from 'clsx';
import { AriaAttribute } from '../../../foundation/dom';
import { useControlled } from '../../../foundation/state';
import ChoiceGroupLayout from '../ChoiceGroupLayout.vue';
import { useFieldControl } from '../UseFieldControl';
import { CheckboxGroupKey, type CheckboxGroupContextValue } from './CheckboxGroupContext';

/** Renders a fieldset of `CheckboxField` items as one multi-select group, keyed by each item's `value`. */
/* `inheritAttrs: false` so `class` and the other attributes reach the fieldset by hand. */
defineOptions({ name: 'CheckboxGroup', inheritAttrs: false });

const props = withDefaults(defineProps<CheckboxGroupProps>(), {
  orientation: Orientation.Vertical,
  /* Explicit `undefined`: each flag falls back to the field. */
  isDisabled: undefined,
  isReadOnly: undefined,
});

const emit = defineEmits<{
  /** Fires when the reader ticks or unticks an item. */
  'update:modelValue': [value: ReadonlyArray<string>];
}>();

/** The `CheckboxField` items, each with its `value`. */
defineSlots<{
  default(): unknown;
  label?(): unknown;
}>();

/* The fieldset takes the field's id, so the items keep their own. */
const control = useFieldControl(props, { owned: [AriaAttribute.Label, AriaAttribute.LabelledBy], isHost: true });

const controlled = useControlled<ReadonlyArray<string>>({
  controlled: () => props.modelValue,
  default: () => props.defaultValue ?? [],
  onChange: (next) => emit('update:modelValue', next),
});

const selected = controlled.value;

const context: CheckboxGroupContextValue = {
  name: () => props.name,
  form: () => control.formId,
  isSelected: (value) => value !== undefined && selected.value.includes(value),
  toggle: (value) => {
    if (value === undefined) return;
    controlled.setValue(
      selected.value.includes(value) ? selected.value.filter((x) => x !== value) : [...selected.value, value],
    );
  },
  isDisabled: () => control.isDisabled,
  isReadOnly: () => control.isReadOnly,
  isInvalid: () => control.isInvalid,
};

provide(CheckboxGroupKey, context);

const layout = useTemplateRef<{ el: HTMLFieldSetElement | null }>('layout');

/** The rendered `<fieldset>`. */
defineExpose({ el: computed(() => layout.value?.el ?? null) });
</script>

<template>
  <ChoiceGroupLayout
    ref="layout"
    :control="control"
    :label="props.label"
    :orientation="props.orientation"
    :class="$attrs.class as ClassValue"
    @form-reset="controlled.reset"
  >
    <template v-if="$slots.label" #label><slot name="label" /></template>
    <slot />
  </ChoiceGroupLayout>
</template>
