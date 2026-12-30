<script lang="ts">
import { PeriodKind } from '../PeriodExtensions';
import type { InputSize } from '../InputStyles';
import type { NativeTriggerAttributes } from '../NativeElementAttributes';

/** Defines props for the year picker. */
export interface YearPickerProps extends /* @vue-ignore */ NativeTriggerAttributes {
  /** The picked year, controlled. The `v-model` binding target; `null` picks nothing. */
  readonly modelValue?: number | null;

  /** The initial year when uncontrolled. */
  readonly defaultValue?: number | null;

  /** The earliest selectable year. */
  readonly min?: number | null;

  /** The latest selectable year. */
  readonly max?: number | null;

  /** The custom per-year disable predicate. */
  readonly isYearDisabled?: (year: number) => boolean;

  /** The trigger's formatter. Default the year in the locale's numerals. */
  readonly format?: (year: number) => string;

  /** The trigger text with no year picked. Default `"Pick a year"`, localized. */
  readonly placeholder?: string;

  /** The trigger size. */
  readonly size?: InputSize;

  /** The trigger's id. Default the surrounding field's. */
  readonly id?: string;

  /** The disabled state. Falls back to the surrounding field's `isDisabled`. */
  readonly isDisabled?: boolean;

  /** Keeps the value but blocks changes. Falls back to the surrounding field's `isReadOnly`. */
  readonly isReadOnly?: boolean;

  /** The required state. Falls back to the surrounding field's `isRequired`. */
  readonly isRequired?: boolean;

  /** The invalid state. Falls back to the surrounding field's `isInvalid`. */
  readonly isInvalid?: boolean;

  /** Whether a × button on the trigger empties the picker. */
  readonly isClearable?: boolean;

  /** The × button's accessible name. Default `"Clear selection"`, localized. */
  readonly clearLabel?: string;

  /** The name of a hidden input that submits the year's digits, empty with none picked. */
  readonly name?: string;
}
</script>

<script setup lang="ts">
import { useAttrs } from 'vue';
import { useLocaleDefaults } from '../../../foundation/i18n';
import PeriodPicker from '../PeriodPicker.vue';

/** Renders a trigger that opens a decade page of years and shows the picked year. */
defineOptions({ name: 'YearPicker', inheritAttrs: false });

const componentProps = withDefaults(defineProps<YearPickerProps>(), {
  modelValue: undefined,
  defaultValue: null,
  min: null,
  max: null,
  /* Explicit `undefined`: Vue casts an absent boolean prop to `false`, which would shadow the field's flag. */
  isDisabled: undefined,
  isReadOnly: undefined,
  isRequired: undefined,
  isInvalid: undefined,
});
const props = useLocaleDefaults(componentProps, 'YearPicker', { placeholder: 'Pick a year' });

const emit = defineEmits<{
  /** Fires when the reader picks a year or clears the pick — the `v-model` half. */
  'update:modelValue': [year: number | null];
}>();

const attrs = useAttrs();
</script>

<template>
  <PeriodPicker
    v-bind="attrs"
    :kind="PeriodKind.Year"
    :model-value="props.modelValue"
    :default-value="props.defaultValue"
    :min="props.min"
    :max="props.max"
    :is-index-disabled="props.isYearDisabled"
    :format-index="props.format"
    :serialize-index="String"
    :placeholder="props.placeholder"
    :size="props.size"
    :id="props.id"
    :is-disabled="props.isDisabled"
    :is-read-only="props.isReadOnly"
    :is-required="props.isRequired"
    :is-invalid="props.isInvalid"
    :is-clearable="props.isClearable"
    :clear-label="props.clearLabel"
    :name="props.name"
    @update:model-value="(year) => emit('update:modelValue', year)"
  />
</template>
