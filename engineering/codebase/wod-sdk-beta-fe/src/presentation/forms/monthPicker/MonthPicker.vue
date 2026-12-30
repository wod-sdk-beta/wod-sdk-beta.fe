<script lang="ts">
import type { Temporal } from 'temporal-polyfill';
import { PeriodExtensions, PeriodKind } from '../PeriodExtensions';
import type { InputSize } from '../InputStyles';
import type { NativeTriggerAttributes } from '../NativeElementAttributes';

/** Defines props for the month picker. */
export interface MonthPickerProps extends /* @vue-ignore */ NativeTriggerAttributes {
  /** The picked month, controlled. The `v-model` binding target; `null` picks nothing. */
  readonly modelValue?: Temporal.PlainYearMonth | null;

  /** The initial month when uncontrolled. */
  readonly defaultValue?: Temporal.PlainYearMonth | null;

  /** The earliest selectable month. */
  readonly min?: Temporal.PlainYearMonth | null;

  /** The latest selectable month. */
  readonly max?: Temporal.PlainYearMonth | null;

  /** The custom per-month disable predicate. */
  readonly isMonthDisabled?: (month: Temporal.PlainYearMonth) => boolean;

  /** The trigger's formatter. Default the localized long month and year. */
  readonly format?: (month: Temporal.PlainYearMonth) => string;

  /** The trigger text with no month picked. Default `"Pick a month"`, localized. */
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

  /** The name of a hidden input that submits ISO `YYYY-MM`, empty with none picked. */
  readonly name?: string;
}
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import { useLocaleDefaults } from '../../../foundation/i18n';
import PeriodPicker from '../PeriodPicker.vue';

/** Renders a trigger that opens a year page of months and shows the picked month. */
defineOptions({ name: 'MonthPicker', inheritAttrs: false });

const componentProps = withDefaults(defineProps<MonthPickerProps>(), {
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
const props = useLocaleDefaults(componentProps, 'MonthPicker', { placeholder: 'Pick a month' });

const emit = defineEmits<{
  /** Fires when the reader picks a month or clears the pick — the `v-model` half. */
  'update:modelValue': [month: Temporal.PlainYearMonth | null];
}>();

const attrs = useAttrs();

const isIndexDisabled = computed(() => {
  const test = props.isMonthDisabled;
  return test ? (index: number) => test(PeriodExtensions.monthAt(index)) : undefined;
});

const formatIndex = computed(() => {
  const format = props.format;
  return format ? (index: number) => format(PeriodExtensions.monthAt(index)) : undefined;
});

/** Maps a month to its index, keeping `null` and `undefined` apart. */
function toIndex(month: Temporal.PlainYearMonth | null | undefined): number | null | undefined {
  return month ? PeriodExtensions.indexOfMonth(month) : month;
}

function serializeIndex(index: number): string {
  return PeriodExtensions.monthAt(index).toString();
}

function onPick(index: number | null): void {
  emit('update:modelValue', index === null ? null : PeriodExtensions.monthAt(index));
}
</script>

<template>
  <PeriodPicker
    v-bind="attrs"
    :kind="PeriodKind.Month"
    :model-value="toIndex(props.modelValue)"
    :default-value="toIndex(props.defaultValue)"
    :min="toIndex(props.min)"
    :max="toIndex(props.max)"
    :is-index-disabled="isIndexDisabled"
    :format-index="formatIndex"
    :serialize-index="serializeIndex"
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
    @update:model-value="onPick"
  />
</template>
