<script lang="ts">
import { Orientation } from '../../../foundation/styles';
import type { NativeFieldsetAttributes } from '../NativeElementAttributes';

/** Defines props for the group of radios. */
export interface RadioGroupProps extends /* @vue-ignore */ NativeFieldsetAttributes {
  /** The group's legend; the `label` slot replaces it. */
  readonly label?: string | number;

  /** The `name` the radios share and submit under. Default generated, which keeps the native arrow keys. */
  readonly name?: string;

  /** The selected value, controlled: the `v-model` target; `null` selects nothing. */
  readonly modelValue?: string | null;

  /** The initial value when uncontrolled. */
  readonly defaultValue?: string | null;

  /** The disabled state of every item. Default the surrounding field's. */
  readonly isDisabled?: boolean;

  /** Whether the selection is kept and changes are refused. Default the surrounding field's. */
  readonly isReadOnly?: boolean;

  /** Whether the form asks for a pick. Default the surrounding field's. */
  readonly isRequired?: boolean;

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
import { useId } from '../../../foundation/identifiers';
import { useControlled } from '../../../foundation/state';
import ChoiceGroupLayout from '../ChoiceGroupLayout.vue';
import { useFieldControl } from '../UseFieldControl';
import { RadioGroupKey, type RadioGroupContextValue } from './RadioGroupContext';

/** Renders a fieldset of `RadioField` or `ChoiceCard` items as one exclusive group under a shared `name`. */
/* `inheritAttrs: false` so `class` and the other attributes reach the fieldset by hand. */
defineOptions({ name: 'RadioGroup', inheritAttrs: false });

const props = withDefaults(defineProps<RadioGroupProps>(), {
  orientation: Orientation.Vertical,
  /* Explicit `undefined`: each flag falls back to the field. */
  isDisabled: undefined,
  isReadOnly: undefined,
  isRequired: undefined,
});

const emit = defineEmits<{
  /** Fires when the reader picks a different item. */
  'update:modelValue': [value: string | null];
}>();

/** The `RadioField` or `ChoiceCard` items, each with its `value`. */
defineSlots<{
  default(): unknown;
  label?(): unknown;
}>();

/* The fieldset takes the field's id, so the items keep their own. */
const control = useFieldControl(props, { owned: [AriaAttribute.Label, AriaAttribute.LabelledBy], isHost: true });

const generatedName = useId();

const controlled = useControlled<string | null>({
  /* Not `??`: `null` is a selection ("nothing"), and only `undefined` leaves the group uncontrolled. */
  controlled: () => props.modelValue,
  default: () => props.defaultValue ?? null,
  onChange: (next) => emit('update:modelValue', next),
});

const selected = controlled.value;

const context: RadioGroupContextValue = {
  name: () => props.name ?? generatedName,
  form: () => control.formId,
  isSelected: (value) => value !== undefined && selected.value === value,
  select: (value) => controlled.setValue(value ?? null),
  isDisabled: () => control.isDisabled,
  isReadOnly: () => control.isReadOnly,
  isInvalid: () => control.isInvalid,
  isRequired: () => control.isRequired,
};

provide(RadioGroupKey, context);

const layout = useTemplateRef<{ el: HTMLFieldSetElement | null }>('layout');

/** The rendered `<fieldset>`. */
defineExpose({ el: computed(() => layout.value?.el ?? null) });
</script>

<template>
  <ChoiceGroupLayout
    ref="layout"
    role="radiogroup"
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
