<script lang="ts">
import type { Temporal } from 'temporal-polyfill';
import type { Weekday } from '../../../foundation/datetime/Weekday';
import type { InputBorder, InputRing, InputSize } from '../InputStyles';
import type { NativeInputAttributes } from '../NativeControlAttributes';

/** Defines props for the typed date and time field. */
export interface DateTimeInputProps extends /* @vue-ignore */ NativeInputAttributes<'min' | 'max'> {
  /** The control size. */
  readonly size?: InputSize;

  /** The border weight. */
  readonly border?: InputBorder;

  /** The focus-ring weight. */
  readonly ring?: InputRing;

  /** The value, controlled. The `v-model` binding target; `null` is the cleared state. */
  readonly modelValue?: Temporal.PlainDateTime | null;

  /** The initial value when uncontrolled. */
  readonly defaultValue?: Temporal.PlainDateTime | null;

  /** The earliest selectable wall-clock instant. */
  readonly min?: Temporal.PlainDateTime | null;

  /** The latest selectable wall-clock instant. */
  readonly max?: Temporal.PlainDateTime | null;

  /** The first weekday of the calendar's rows, not of the native panel's. Default the locale's. */
  readonly weekStartsOn?: Weekday;

  /** Renders a bare `<input type="datetime-local">` in place of the popover: the browser's own, unstyled panel. */
  readonly isNative?: boolean;

  /** The minute interval offered in the popover and as the native step. Default 5. */
  readonly minuteStep?: number;

  /** The empty-state text of the typed field. */
  readonly placeholder?: string;

  /** The name of a hidden input that submits the ISO value. */
  readonly name?: string;

  /** The control's id. Default the surrounding field's. */
  readonly id?: string;

  /** The disabled state. Falls back to the surrounding field's `isDisabled`. */
  readonly isDisabled?: boolean;

  /** Keeps the value but blocks changes. Falls back to the surrounding field's `isReadOnly`. */
  readonly isReadOnly?: boolean;

  /** The required state. Falls back to the surrounding field's `isRequired`. */
  readonly isRequired?: boolean;

  /** The invalid state. Falls back to the surrounding field's `isInvalid`. */
  readonly isInvalid?: boolean;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { CalendarClock } from 'lucide-vue-next';
import {
  clampDate,
  clampDateTime,
  formatPlainDateTime,
  isDateTimeInBounds,
  isSameTemporal,
  normalizeMinuteStep,
  parsePlainDate,
  parsePlainDateTime,
  today,
} from '../../../foundation/datetime/TemporalExtensions';
import { SecondsPerMinute } from '../../../foundation/datetime/TimeUnits';
import { useLocale } from '../../../foundation/i18n';
import { useControlled } from '../../../foundation/state';
import CalendarPicker from '../calendarPicker/CalendarPicker.vue';
import HiddenFormInput from '../HiddenFormInput.vue';
import TimeColumns from '../TimeColumns.vue';
import TypedPopoverInput, { NativePickerType } from '../TypedPopoverInput.vue';
import { useDraftValue } from '../UseDraftValue';
import { useFieldControl } from '../UseFieldControl';

/** Renders a typed `YYYY-MM-DD HH:MM` field, a wall clock without a zone, with a calendar and time columns. */
defineOptions({ name: 'DateTimeInput', inheritAttrs: false });

const props = withDefaults(defineProps<DateTimeInputProps>(), {
  minuteStep: 5,
  placeholder: 'YYYY-MM-DD HH:MM',
  /* Explicit `undefined`: Vue casts an absent boolean prop to `false`, which would shadow the field's flag. */
  isDisabled: undefined,
  isReadOnly: undefined,
  isRequired: undefined,
  isInvalid: undefined,
});

const emit = defineEmits<{
  /** Fires when the reader types or picks a date and time — the `v-model` half. */
  'update:modelValue': [value: Temporal.PlainDateTime | null];
  /** Fires once for text that is no date and time in range, over the held value; native fields pass `''`. */
  invalid: [draft: string];
}>();

const locale = useLocale();
const control = useFieldControl(props, { owned: ['value'], isHost: true });

const controlled = useControlled<Temporal.PlainDateTime | null>({
  controlled: () => props.modelValue,
  default: () => props.defaultValue ?? null,
  onChange: (next) => emit('update:modelValue', next),
});
const value = controlled.value;

const draft = useDraftValue({
  controlled,
  format: formatDraft,
  parse: parseDateTimeText,
  isAllowed,
  isSame: isSameTemporal,
  isInactive: () => control.isInactive,
  onInvalid: (text) => emit('invalid', text),
});

const input = useTemplateRef<{ el: HTMLInputElement | null }>('input');

const calendarValue = computed(() => value.value?.toPlainDate() ?? null);
const minDate = computed(() => props.min?.toPlainDate() ?? null);
const maxDate = computed(() => props.max?.toPlainDate() ?? null);
const panelDate = computed(resolvePanelDate);
const minTime = computed(() => (minDate.value?.equals(panelDate.value) ? (props.min?.toPlainTime() ?? null) : null));
const maxTime = computed(() => (maxDate.value?.equals(panelDate.value) ? (props.max?.toPlainTime() ?? null) : null));
const timeValue = computed(() => value.value?.toPlainTime() ?? null);

/** Returns the day the panel edits: the picked one, else today within the bounds. */
function resolvePanelDate(): Temporal.PlainDate {
  return clampDate(calendarValue.value ?? today(), minDate.value, maxDate.value);
}

/** Writes the ISO text a native input takes, or with a space for the `T` in the typed field. */
function formatDraft(dateTime: Temporal.PlainDateTime | null): string {
  const iso = formatPlainDateTime(dateTime);
  return props.isNative ? iso : iso.replace('T', ' ');
}

/** Reads `YYYY-MM-DD HH:MM`, its `T` spelling, or a bare date as its midnight. */
function parseDateTimeText(text: string): Temporal.PlainDateTime | null {
  const normalized = text.trim().replace(/\s+/, 'T');
  return parsePlainDateTime(normalized) ?? parsePlainDate(normalized)?.toPlainDateTime() ?? null;
}

function isAllowed(dateTime: Temporal.PlainDateTime): boolean {
  return isDateTimeInBounds(dateTime, props.min, props.max);
}

/** Keeps the time already set when the day changes; the panel stays open for the other half. */
function onCalendarChange(date: Temporal.PlainDate | null): void {
  if (control.isInactive) return;
  if (!date) {
    controlled.setValue(null);
    return;
  }
  const next = clampDateTime(date.toPlainDateTime(value.value?.toPlainTime()), props.min, props.max);
  if (isAllowed(next)) controlled.setValue(next);
}

/** Puts a picked time on the panel's day. */
function onColumnsChange(time: Temporal.PlainTime): void {
  if (control.isInactive) return;
  const next = resolvePanelDate().toPlainDateTime(time);
  if (isAllowed(next)) controlled.setValue(next);
}

/** The rendered `<input>`. */
defineExpose({ el: computed(() => input.value?.el ?? null) });
</script>

<template>
  <TypedPopoverInput
    ref="input"
    :control="control"
    :draft="draft"
    :native-type="props.isNative ? NativePickerType.DateTime : undefined"
    :min="formatPlainDateTime(props.min)"
    :max="formatPlainDateTime(props.max)"
    :step="normalizeMinuteStep(props.minuteStep) * SecondsPerMinute"
    :placeholder="props.placeholder"
    :size="props.size"
    :border="props.border"
    :ring="props.ring"
    :icon="CalendarClock"
    :open-label="locale.t('DateTimeInput.chooseDateAndTime', undefined, 'Choose date and time')"
    :invalid-message="locale.t('DateTimeInput.invalidMessage', undefined, 'Enter a valid date and time')"
    :class="$attrs.class"
  >
    <template #panel>
      <div class="flex items-start gap-2">
        <CalendarPicker
          :model-value="calendarValue"
          :is-disabled="control.isInactive"
          :default-month="panelDate"
          :min="minDate"
          :max="maxDate"
          :week-starts-on="props.weekStartsOn"
          @update:model-value="onCalendarChange"
          @select="draft.restore()"
        />
        <TimeColumns
          :is-disabled="control.isInactive"
          :min="minTime"
          :max="maxTime"
          :model-value="timeValue"
          :minute-step="props.minuteStep"
          @update:model-value="onColumnsChange"
        />
      </div>
    </template>
    <HiddenFormInput :control="control" :name="props.name" :value="formatPlainDateTime(value)" />
  </TypedPopoverInput>
</template>
