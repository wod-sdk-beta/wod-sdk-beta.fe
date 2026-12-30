<script lang="ts">
import { Temporal } from 'temporal-polyfill';

/** Defines props for the hour and minute listboxes the time and date-time controls share. */
export interface TimeColumnsProps {
  /** The selected time; `null` selects nothing. */
  readonly modelValue: Temporal.PlainTime | null;

  /** The minutes between the offered rows, a whole number from 1 to 60. Default 5, as for any other value. */
  readonly minuteStep?: number;

  /** The earliest selectable time. */
  readonly min?: Temporal.PlainTime | null;

  /** The latest selectable time. */
  readonly max?: Temporal.PlainTime | null;

  /** Blocks changes and takes both columns out of the tab order. */
  readonly isDisabled?: boolean;

  /** Blocks changes and keeps both columns focusable. */
  readonly isReadOnly?: boolean;
}

/** @internal Defines a column of time rows. */
const TimeColumn = {
  /** Refers to the hour rows. */
  Hour: 'hour',

  /** Refers to the minute rows. */
  Minute: 'minute',
} as const;

type TimeColumn = (typeof TimeColumn)[keyof typeof TimeColumn];

/** @internal The rows PageUp and PageDown move over. */
const PageStep = 5;
</script>

<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue';
import {
  clampTime,
  isSameTemporal,
  isTimeInBounds,
  normalizeMinuteStep,
} from '../../foundation/datetime/TemporalExtensions';
import { HoursPerDay, MinutesPerHour, TimeFieldWidth } from '../../foundation/datetime/TimeUnits';
import { ButtonType, dataAttr, Key, KeyExtensions } from '../../foundation/dom';
import { useLocale } from '../../foundation/i18n';
import { useId } from '../../foundation/identifiers';
import { NumberExtensions } from '../../foundation/numbers/NumberExtensions';
import { useRootAttrs } from '../../foundation/styles';
import { timeCellVariants, TimeColumnClass, TimeColumnsClass } from './TimeColumns.variants';

/** Renders the paired hour and minute listboxes, scrolling the active rows into view. */
defineOptions({ name: 'TimeColumns', inheritAttrs: false });

const props = defineProps<TimeColumnsProps>();

const emit = defineEmits<{
  /** Fires when the reader picks another hour or minute. */
  'update:modelValue': [value: Temporal.PlainTime];
}>();

const { classes, rest } = useRootAttrs(() => TimeColumnsClass);
const locale = useLocale();
const id = useId('time-columns');
const root = useTemplateRef<HTMLDivElement>('root');

const hours = Array.from({ length: HoursPerDay }, (_, hour) => hour);
const minutes = computed(() => {
  const step = normalizeMinuteStep(props.minuteStep);
  const rows = Array.from({ length: Math.ceil(MinutesPerHour / step) }, (_, index) => index * step);
  /* The picked and the bounding minutes stay reachable when they fall off the step. */
  for (const time of [props.modelValue, props.min, props.max]) if (time) rows.push(time.minute);
  return [...new Set(rows)].sort((a, b) => a - b);
});

const isInactive = computed(() => props.isDisabled || props.isReadOnly);
const activeHour = ref<number | null>(null);
const activeMinute = ref<number | null>(null);
/** The hour the minute rows are checked against. */
const selectedHour = computed(() => props.modelValue?.hour ?? activeHour.value ?? props.min?.hour ?? 0);

const columns = computed(() => [
  {
    column: TimeColumn.Hour,
    idPrefix: `${id}-h`,
    label: locale.t('TimeColumns.hours', undefined, 'Hours'),
    rows: hours,
    activeRow: activeHour.value,
    pickedRow: props.modelValue?.hour,
    isEnabled: isHourEnabled,
  },
  {
    column: TimeColumn.Minute,
    idPrefix: `${id}-m`,
    label: locale.t('TimeColumns.minutes', undefined, 'Minutes'),
    rows: minutes.value,
    activeRow: activeMinute.value,
    pickedRow: props.modelValue?.minute,
    isEnabled: isMinuteEnabled,
  },
]);

watch(
  () => [props.modelValue, props.min, props.max, props.minuteStep],
  () => {
    const value = props.modelValue;
    activeHour.value = value && isHourEnabled(value.hour) ? value.hour : (hours.find(isHourEnabled) ?? null);
    activeMinute.value =
      value && isMinuteEnabled(value.minute) ? value.minute : (minutes.value.find(isMinuteEnabled) ?? null);
  },
  { immediate: true },
);

watch(
  [activeHour, activeMinute],
  async () => {
    await nextTick();
    const rows = root.value?.querySelectorAll<HTMLElement>('[data-active]');
    rows?.forEach((row) => row.scrollIntoView?.({ block: 'nearest' }));
  },
  { flush: 'post' },
);

/** Returns the time a picked hour lands on: the kept minute, pulled inside the bounds. */
function timeOfHour(hour: number): Temporal.PlainTime {
  return clampTime(new Temporal.PlainTime(hour, props.modelValue?.minute ?? 0), props.min, props.max);
}

function isHourEnabled(hour: number): boolean {
  const time = timeOfHour(hour);
  return time.hour === hour && isTimeInBounds(time, props.min, props.max);
}

function isMinuteEnabled(minute: number): boolean {
  return isTimeInBounds(new Temporal.PlainTime(selectedHour.value, minute), props.min, props.max);
}

function select(column: TimeColumn, row: number): void {
  if (isInactive.value) return;
  const next = column === TimeColumn.Hour ? timeOfHour(row) : new Temporal.PlainTime(selectedHour.value, row);
  if (!isTimeInBounds(next, props.min, props.max)) return;
  if (column === TimeColumn.Hour) activeHour.value = next.hour;
  activeMinute.value = next.minute;
  root.value?.querySelector<HTMLElement>(`[data-column="${column}"]`)?.focus();
  if (!isSameTemporal(props.modelValue, next)) emit('update:modelValue', next);
}

function onKeydown(event: KeyboardEvent, column: TimeColumn): void {
  if (event.defaultPrevented || KeyExtensions.isComposing(event) || isInactive.value) return;
  const active = column === TimeColumn.Hour ? activeHour : activeMinute;
  const rows = column === TimeColumn.Hour ? hours.filter(isHourEnabled) : minutes.value.filter(isMinuteEnabled);
  if (!rows.length) return;
  if (KeyExtensions.isActivation(event)) {
    event.preventDefault();
    if (active.value !== null) select(column, active.value);
    return;
  }
  const index = rows.indexOf(active.value ?? -1);
  const targets: Readonly<Record<string, number>> = {
    [Key.ArrowDown]: index + 1,
    [Key.ArrowUp]: index - 1,
    [Key.Home]: 0,
    [Key.End]: rows.length - 1,
    [Key.PageDown]: index + PageStep,
    [Key.PageUp]: index - PageStep,
  };
  const target = targets[event.key];
  if (target === undefined) return;
  event.preventDefault();
  active.value = rows[NumberExtensions.clamp(target, 0, rows.length - 1)] ?? null;
}

function pad(row: number): string {
  return String(row).padStart(TimeFieldWidth, '0');
}

/** The root element. */
defineExpose({ el: root });
</script>

<template>
  <div ref="root" :class="classes" v-bind="rest">
    <div
      v-for="list in columns"
      :key="list.column"
      role="listbox"
      :data-column="list.column"
      :aria-label="list.label"
      :tabindex="props.isDisabled ? -1 : 0"
      :aria-disabled="props.isDisabled || undefined"
      :aria-readonly="props.isReadOnly || undefined"
      :aria-activedescendant="list.activeRow === null ? undefined : `${list.idPrefix}-${list.activeRow}`"
      :class="[TimeColumnClass, { 'pe-1': list.column === TimeColumn.Hour }]"
      @keydown="onKeydown($event, list.column)"
    >
      <button
        v-for="row in list.rows"
        :id="`${list.idPrefix}-${row}`"
        :key="row"
        :type="ButtonType.Button"
        role="option"
        tabindex="-1"
        :disabled="isInactive || !list.isEnabled(row)"
        :aria-selected="list.pickedRow === row"
        :data-active="dataAttr(list.activeRow === row)"
        :data-selected="dataAttr(list.pickedRow === row)"
        :class="timeCellVariants({ isSelected: list.pickedRow === row, isActive: list.activeRow === row })"
        @click="select(list.column, row)"
      >
        {{ pad(row) }}
      </button>
    </div>
  </div>
</template>
