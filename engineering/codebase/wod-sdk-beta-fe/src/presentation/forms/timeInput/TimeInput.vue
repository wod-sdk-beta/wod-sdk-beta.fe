<script lang="ts">
import { Temporal } from 'temporal-polyfill';
import type { InputBorder, InputRing, InputSize } from '../InputStyles';
import type { NativeInputAttributes } from '../NativeControlAttributes';

/** Defines props for the typed time field. */
export interface TimeInputProps extends /* @vue-ignore */ NativeInputAttributes<'min' | 'max'> {
  /** The control size. */
  readonly size?: InputSize;

  /** The border weight. */
  readonly border?: InputBorder;

  /** The focus-ring weight. */
  readonly ring?: InputRing;

  /** The value, controlled. The `v-model` binding target; `null` is the cleared state. */
  readonly modelValue?: Temporal.PlainTime | null;

  /** The initial value when uncontrolled. */
  readonly defaultValue?: Temporal.PlainTime | null;

  /** Renders a bare `<input type="time">` in place of the popover: the browser's own, unstyled panel. */
  readonly isNative?: boolean;

  /** The minute interval offered in the popover and as the native step. Default 5. */
  readonly minuteStep?: number;

  /** The earliest time of day allowed, inclusive. */
  readonly min?: Temporal.PlainTime | null;

  /** The latest time of day allowed, inclusive. */
  readonly max?: Temporal.PlainTime | null;

  /** The empty-state text of the typed field. */
  readonly placeholder?: string;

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

/** @internal Accepts `9`, `930`, `9:30` and `09:30:15.5`: an hour alone, or with minutes and seconds. */
const TimeTextPattern = /^(\d{1,2})(?::?(\d{2})(?::?(\d{2})(?:\.(\d{1,9}))?)?)?$/;

/** @internal Reads typed text as a time of day, or `null` when it is not one. */
function parseTimeText(text: string): Temporal.PlainTime | null {
  const match = TimeTextPattern.exec(text.trim());
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = match[2] === undefined ? 0 : Number(match[2]);
  const second = match[3] === undefined ? 0 : Number(match[3]);
  if (hour > 23 || minute > 59 || second > 59) return null;
  const nanos = match[4] === undefined ? 0 : Number(match[4].padEnd(9, '0'));
  return new Temporal.PlainTime(
    hour,
    minute,
    second,
    Math.floor(nanos / 1_000_000),
    Math.floor(nanos / 1000) % 1000,
    nanos % 1000,
  );
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { Clock } from 'lucide-vue-next';
import {
  formatPlainTime,
  isSameTemporal,
  isTimeInBounds,
  normalizeMinuteStep,
} from '../../../foundation/datetime/TemporalExtensions';
import { SecondsPerMinute } from '../../../foundation/datetime/TimeUnits';
import { useLocale } from '../../../foundation/i18n';
import { useControlled } from '../../../foundation/state';
import TimeColumns from '../TimeColumns.vue';
import TypedPopoverInput, { NativePickerType } from '../TypedPopoverInput.vue';
import { useDraftValue } from '../UseDraftValue';
import { useFieldControl } from '../UseFieldControl';

/** Renders a typed `HH:MM` field with hour and minute columns on its trailing button. */
defineOptions({ name: 'TimeInput', inheritAttrs: false });

const props = withDefaults(defineProps<TimeInputProps>(), {
  minuteStep: 5,
  placeholder: '--:--',
  /* Explicit `undefined`: Vue casts an absent boolean prop to `false`, which would shadow the field's flag. */
  isDisabled: undefined,
  isReadOnly: undefined,
  isRequired: undefined,
  isInvalid: undefined,
});

const emit = defineEmits<{
  /** Fires when the reader types a time or picks one in the popover — the `v-model` half. */
  'update:modelValue': [value: Temporal.PlainTime | null];
  /** Fires once for text that is no time in range, which stays over the held value; native fields pass `''`. */
  invalid: [draft: string];
}>();

const locale = useLocale();
const control = useFieldControl(props, { owned: ['value'], isHost: true });

const controlled = useControlled<Temporal.PlainTime | null>({
  controlled: () => props.modelValue,
  default: () => props.defaultValue ?? null,
  onChange: (next) => emit('update:modelValue', next),
});
const value = controlled.value;

const draft = useDraftValue({
  controlled,
  format: formatPlainTime,
  parse: parseTimeText,
  isAllowed,
  isSame: isSameTemporal,
  isInactive: () => control.isInactive,
  onInvalid: (text) => emit('invalid', text),
});

const input = useTemplateRef<{ el: HTMLInputElement | null }>('input');

function isAllowed(time: Temporal.PlainTime): boolean {
  return isTimeInBounds(time, props.min, props.max);
}

/** Takes a pick from the columns; the panel stays open, since the hour and the minute are two picks. */
function onColumnsChange(next: Temporal.PlainTime): void {
  if (control.isInactive || !isAllowed(next)) return;
  controlled.setValue(next);
}

/** The rendered `<input>`. */
defineExpose({ el: computed(() => input.value?.el ?? null) });
</script>

<template>
  <TypedPopoverInput
    ref="input"
    inputmode="numeric"
    :control="control"
    :draft="draft"
    :native-type="props.isNative ? NativePickerType.Time : undefined"
    :min="formatPlainTime(props.min)"
    :max="formatPlainTime(props.max)"
    :step="normalizeMinuteStep(props.minuteStep) * SecondsPerMinute"
    :placeholder="props.placeholder"
    :size="props.size"
    :border="props.border"
    :ring="props.ring"
    :icon="Clock"
    :open-label="locale.t('TimeInput.chooseTime', undefined, 'Choose time')"
    :invalid-message="locale.t('TimeInput.invalidMessage', undefined, 'Enter a valid time')"
    :class="$attrs.class"
  >
    <template #panel>
      <TimeColumns
        :is-disabled="control.isInactive"
        :min="props.min"
        :max="props.max"
        :model-value="value"
        :minute-step="props.minuteStep"
        @update:model-value="onColumnsChange"
      />
    </template>
  </TypedPopoverInput>
</template>
