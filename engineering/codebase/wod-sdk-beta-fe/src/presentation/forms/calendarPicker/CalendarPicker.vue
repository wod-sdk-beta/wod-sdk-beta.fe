<script lang="ts">
import type { Temporal } from 'temporal-polyfill';
import type { Weekday } from '../../../foundation/datetime/Weekday';
import type { NativeHostAttributes } from '../NativeControlAttributes';

/** Defines props for the single-day calendar. */
export interface CalendarPickerProps extends /* @vue-ignore */ NativeHostAttributes {
  /** The picked date, controlled. The `v-model` binding target; `null` picks nothing. */
  readonly modelValue?: Temporal.PlainDate | null;

  /** The initial date when uncontrolled. */
  readonly defaultValue?: Temporal.PlainDate | null;

  /** The month shown first. Default the picked date's, else today's. */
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

  /** The hidden input's name, which submits the ISO date. */
  readonly name?: string;
}
</script>

<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { formatPlainDate, isSameDay } from '../../../foundation/datetime/TemporalExtensions';
import { AriaAttribute, dataAttr } from '../../../foundation/dom';
import { useLocale } from '../../../foundation/i18n';
import { useControlled } from '../../../foundation/state';
import { useRootAttrs } from '../../../foundation/styles';
import HiddenFormInput from '../HiddenFormInput.vue';
import MonthGrid, { type MonthGridDayMeta, type MonthGridDayProps } from '../MonthGrid.vue';
import ReadOnlyHint from '../ReadOnlyHint.vue';
import { useCalendarControl } from '../UseCalendarControl';
import { useNativeFormReset, type FormElementHandle } from '../UseNativeFormReset';
import { calendarDayVariants } from './CalendarPicker.variants';

/** Renders a month grid where one day is picked, navigated by keyboard and bounded by min and max. */
defineOptions({ name: 'CalendarPicker', inheritAttrs: false });

const props = withDefaults(defineProps<CalendarPickerProps>(), {
  isDateDisabled: undefined,
  isDisabled: undefined,
  isReadOnly: undefined,
});

const emit = defineEmits<{
  /** Fires when the reader picks another day — the `v-model` half. */
  'update:modelValue': [date: Temporal.PlainDate | null];
  /** Fires on every pick, the picked day pressed again included, so a panel can close. */
  select: [date: Temporal.PlainDate];
}>();

const controlled = useControlled<Temporal.PlainDate | null>({
  controlled: () => props.modelValue,
  default: () => props.defaultValue ?? null,
  onChange: (next) => emit('update:modelValue', next),
});
const selected = controlled.value;

const { classes } = useRootAttrs();
const locale = useLocale();
const { control, groupAttrs, viewMonth, focusedDate, isDayDisabled } = useCalendarControl(props, selected.value);

const root = useTemplateRef<HTMLDivElement>('root');
const formInput = useTemplateRef<FormElementHandle>('formInput');
const formResetRevision = useNativeFormReset(formInput, controlled.reset);

function onDayActivate(date: Temporal.PlainDate): void {
  if (isDayDisabled(date)) return;
  if (!isSameDay(selected.value, date)) controlled.setValue(date);
  emit('select', date);
}

function dayProps(date: Temporal.PlainDate, { isToday }: MonthGridDayMeta): MonthGridDayProps {
  const isSelected = isSameDay(selected.value, date);
  return {
    [AriaAttribute.Selected]: isSelected,
    'data-selected': dataAttr(isSelected),
    class: calendarDayVariants({ isSelected, isMarkedToday: isToday && !isSelected }),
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
      :label="control.ariaLabel ?? locale.t('CalendarPicker.label', undefined, 'Calendar')"
    />
    <ReadOnlyHint v-if="control.readOnlyHintId" :id="control.readOnlyHintId" />
    <HiddenFormInput ref="formInput" :control="control" :name="props.name" :value="formatPlainDate(selected)" />
  </div>
</template>
