<script lang="ts">
import type { Temporal } from 'temporal-polyfill';
import type { Weekday } from '../../../foundation/datetime/Weekday';
import type { InputBorder, InputRing, InputSize } from '../InputStyles';
import type { NativeInputAttributes } from '../NativeControlAttributes';

/** Defines props for the typed date field. */
export interface DateInputProps extends /* @vue-ignore */ NativeInputAttributes<'min' | 'max'> {
  /** The control size. */
  readonly size?: InputSize;

  /** The border weight. */
  readonly border?: InputBorder;

  /** The focus-ring weight. */
  readonly ring?: InputRing;

  /** The value, controlled. The `v-model` binding target; `null` is the cleared state. */
  readonly modelValue?: Temporal.PlainDate | null;

  /** The initial value when uncontrolled. */
  readonly defaultValue?: Temporal.PlainDate | null;

  /** The earliest selectable date. */
  readonly min?: Temporal.PlainDate | null;

  /** The latest selectable date. */
  readonly max?: Temporal.PlainDate | null;

  /** The first weekday of the calendar's rows, not of the native panel's. Default the locale's. */
  readonly weekStartsOn?: Weekday;

  /** Renders a bare `<input type="date">` in place of the popover: the browser's own, unstyled panel. */
  readonly isNative?: boolean;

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
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { Calendar } from 'lucide-vue-next';
import {
  formatPlainDate,
  isDateDisabled,
  isSameTemporal,
  parsePlainDate,
  today,
} from '../../../foundation/datetime/TemporalExtensions';
import { useLocale } from '../../../foundation/i18n';
import { useControlled } from '../../../foundation/state';
import CalendarPicker from '../calendarPicker/CalendarPicker.vue';
import TypedPopoverInput, { NativePickerType } from '../TypedPopoverInput.vue';
import { useDraftValue } from '../UseDraftValue';
import { useFieldControl } from '../UseFieldControl';

/** Renders a typed `YYYY-MM-DD` field with a calendar on its trailing button; `DatePicker` is the button-only peer. */
defineOptions({ name: 'DateInput', inheritAttrs: false });

const props = withDefaults(defineProps<DateInputProps>(), {
  placeholder: 'YYYY-MM-DD',
  /* Explicit `undefined`: Vue casts an absent boolean prop to `false`, which would shadow the field's flag. */
  isDisabled: undefined,
  isReadOnly: undefined,
  isRequired: undefined,
  isInvalid: undefined,
});

const emit = defineEmits<{
  /** Fires when the reader types a date or picks one in the calendar — the `v-model` half. */
  'update:modelValue': [value: Temporal.PlainDate | null];
  /** Fires once for text that is no date in range, which stays over the held value; native fields pass `''`. */
  invalid: [draft: string];
}>();

const locale = useLocale();
const control = useFieldControl(props, { owned: ['value'], isHost: true });

const controlled = useControlled<Temporal.PlainDate | null>({
  controlled: () => props.modelValue,
  default: () => props.defaultValue ?? null,
  onChange: (next) => emit('update:modelValue', next),
});
const value = controlled.value;

const draft = useDraftValue({
  controlled,
  format: formatPlainDate,
  parse: parsePlainDate,
  isAllowed,
  isSame: isSameTemporal,
  isInactive: () => control.isInactive,
  onInvalid: (text) => emit('invalid', text),
});

const input = useTemplateRef<{ el: HTMLInputElement | null }>('input');

function isAllowed(date: Temporal.PlainDate): boolean {
  return !isDateDisabled(date, { min: props.min, max: props.max });
}

function onCalendarChange(next: Temporal.PlainDate | null): void {
  if (!control.isInactive) controlled.setValue(next);
}

/** Closes the panel on a pick, which replaces refused text even with the date held. */
function onCalendarSelect(close: () => void): void {
  draft.restore();
  close();
}

/** The rendered `<input>`. */
defineExpose({ el: computed(() => input.value?.el ?? null) });
</script>

<template>
  <TypedPopoverInput
    ref="input"
    :control="control"
    :draft="draft"
    :native-type="props.isNative ? NativePickerType.Date : undefined"
    :min="formatPlainDate(props.min)"
    :max="formatPlainDate(props.max)"
    :placeholder="props.placeholder"
    :size="props.size"
    :border="props.border"
    :ring="props.ring"
    :icon="Calendar"
    :open-label="locale.t('DateInput.chooseDate', undefined, 'Choose date')"
    :invalid-message="locale.t('DateInput.invalidMessage', undefined, 'Enter a valid date')"
    :class="$attrs.class"
  >
    <template #panel="{ close }">
      <CalendarPicker
        :model-value="value"
        :is-disabled="control.isInactive"
        :default-month="value ?? today()"
        :min="props.min"
        :max="props.max"
        :week-starts-on="props.weekStartsOn"
        @update:model-value="onCalendarChange"
        @select="onCalendarSelect(close)"
      />
    </template>
  </TypedPopoverInput>
</template>
