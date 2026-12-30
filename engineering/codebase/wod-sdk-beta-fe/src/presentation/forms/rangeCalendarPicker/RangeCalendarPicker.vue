<script lang="ts">
import { Temporal } from 'temporal-polyfill';
import type { Weekday } from '../../../foundation/datetime/Weekday';
import type { NativeHostAttributes } from '../NativeControlAttributes';

/** Defines a completed date range. Both ends are set; the range in progress is the calendar's own. */
export interface DateRange {
  readonly start: Temporal.PlainDate;
  readonly end: Temporal.PlainDate;
}

/** Defines props for the range calendar. */
export interface RangeCalendarPickerProps extends /* @vue-ignore */ NativeHostAttributes {
  /** The picked range, controlled. The `v-model` binding target; `null` picks nothing. */
  readonly modelValue?: DateRange | null;

  /** The initial range when uncontrolled. */
  readonly defaultValue?: DateRange | null;

  /** The month shown first. Default the range's first day's, else today's. */
  readonly defaultMonth?: Temporal.PlainDate;

  /** The earliest selectable date. */
  readonly min?: Temporal.PlainDate | null;

  /** The latest selectable date. */
  readonly max?: Temporal.PlainDate | null;

  /** The custom per-day disable predicate. */
  readonly isDateDisabled?: (date: Temporal.PlainDate) => boolean;

  /** The first weekday of the calendar's rows. Default the locale's: Sunday for `en`, Monday for `ru` and `uz`. */
  readonly weekStartsOn?: Weekday;

  /** The disabled state. Falls back to the surrounding field's `isDisabled`. */
  readonly isDisabled?: boolean;

  /** Keeps the value but blocks changes. Falls back to the surrounding field's `isReadOnly`. */
  readonly isReadOnly?: boolean;

  /** The name stem of two hidden inputs, `{name}_start` and `{name}_end`, that submit the ISO dates. */
  readonly name?: string;
}
</script>

<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue';
import { formatPlainDate, isInRange, isSameDay } from '../../../foundation/datetime/TemporalExtensions';
import { AriaAttribute, dataAttr } from '../../../foundation/dom';
import { useLocale } from '../../../foundation/i18n';
import { useControlled } from '../../../foundation/state';
import { useRootAttrs } from '../../../foundation/styles';
import HiddenFormInput from '../HiddenFormInput.vue';
import MonthGrid, { type MonthGridDayMeta, type MonthGridDayProps } from '../MonthGrid.vue';
import ReadOnlyHint from '../ReadOnlyHint.vue';
import { useCalendarControl } from '../UseCalendarControl';
import { useNativeFormReset, type FormElementHandle } from '../UseNativeFormReset';
import { rangeDayVariants } from './RangeCalendarPicker.variants';

/** Renders a month grid where two clicks set a range, previewing the span under the pointer. */
defineOptions({ name: 'RangeCalendarPicker', inheritAttrs: false });

const props = withDefaults(defineProps<RangeCalendarPickerProps>(), {
  isDateDisabled: undefined,
  isDisabled: undefined,
  isReadOnly: undefined,
});

const emit = defineEmits<{
  /** Fires when the second click completes the range, or the first clears it — the `v-model` half. */
  'update:modelValue': [range: DateRange | null];
}>();

const controlled = useControlled<DateRange | null>({
  controlled: () => props.modelValue,
  default: () => props.defaultValue ?? null,
  onChange: (next) => emit('update:modelValue', next),
});
const range = controlled.value;

const { classes } = useRootAttrs();
const locale = useLocale();
const { control, groupAttrs, viewMonth, focusedDate, isDayDisabled } = useCalendarControl(
  props,
  range.value?.start ?? null,
);

const hoveredDate = ref<Temporal.PlainDate | null>(null);
const pendingStart = ref<Temporal.PlainDate | null>(null);
const previewEnd = computed(() => (pendingStart.value ? hoveredDate.value : (range.value?.end ?? null)));

const root = useTemplateRef<HTMLDivElement>('root');
const formInput = useTemplateRef<FormElementHandle>('formInput');
const formResetRevision = useNativeFormReset(formInput, () => {
  controlled.reset();
  pendingStart.value = null;
  hoveredDate.value = null;
});

/** Opens a range on the first click, which clears the value, and completes it on the second. */
function onDayActivate(date: Temporal.PlainDate): void {
  if (isDayDisabled(date)) return;
  const start = pendingStart.value;
  if (!start) {
    pendingStart.value = date;
    controlled.setValue(null);
    return;
  }
  const isForward = Temporal.PlainDate.compare(start, date) <= 0;
  controlled.setValue(isForward ? { start, end: date } : { start: date, end: start });
  pendingStart.value = null;
}

function dayProps(date: Temporal.PlainDate, { isToday }: MonthGridDayMeta): MonthGridDayProps {
  const isStart = isSameDay(date, range.value?.start ?? null) || isSameDay(date, pendingStart.value);
  const isEnd = isSameDay(date, range.value?.end ?? null);
  const isEndpoint = isStart || isEnd;
  const isBetween = !isEndpoint && isInRange(date, pendingStart.value ?? range.value?.start, previewEnd.value);
  return {
    [AriaAttribute.Selected]: isEndpoint,
    'data-range-start': dataAttr(isStart),
    'data-range-end': dataAttr(isEnd),
    'data-in-range': dataAttr(isBetween),
    onPointerenter: () => {
      hoveredDate.value = date;
    },
    onPointerleave: () => {
      if (isSameDay(hoveredDate.value, date)) hoveredDate.value = null;
    },
    class: rangeDayVariants({
      isStart,
      isEnd,
      isBetween,
      isRounded: !isEndpoint && (!isBetween || isToday),
      isMarkedToday: !isEndpoint && isToday,
    }),
  };
}

/** The rendered element. */
defineExpose({ el: root });
</script>

<template>
  <div :key="formResetRevision" ref="root" v-bind="groupAttrs" :class="classes">
    <MonthGrid
      v-model:view-month="viewMonth"
      v-model:focused-date="focusedDate"
      :is-day-disabled="isDayDisabled"
      :on-day-activate="onDayActivate"
      :day-props="dayProps"
      :week-starts-on="props.weekStartsOn"
      :label="control.ariaLabel ?? locale.t('RangeCalendarPicker.label', undefined, 'Date range')"
    />
    <ReadOnlyHint v-if="control.readOnlyHintId" :id="control.readOnlyHintId" />
    <HiddenFormInput
      ref="formInput"
      :control="control"
      :name="props.name && `${props.name}_start`"
      :value="formatPlainDate(range?.start)"
    />
    <HiddenFormInput
      :control="control"
      :name="props.name && `${props.name}_end`"
      :value="formatPlainDate(range?.end)"
    />
  </div>
</template>
