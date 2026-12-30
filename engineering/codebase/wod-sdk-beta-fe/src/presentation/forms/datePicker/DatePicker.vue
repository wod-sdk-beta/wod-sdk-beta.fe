<script lang="ts">
import type { Temporal } from 'temporal-polyfill';
import type { Weekday } from '../../../foundation/datetime/Weekday';
import type { InputSize } from '../InputStyles';
import type { NativeTriggerAttributes } from '../NativeElementAttributes';

/** Defines props for the date picker. */
export interface DatePickerProps extends /* @vue-ignore */ NativeTriggerAttributes {
  /** The picked date, controlled. The `v-model` binding target; `null` picks nothing. */
  readonly modelValue?: Temporal.PlainDate | null;

  /** The initial date when uncontrolled. */
  readonly defaultValue?: Temporal.PlainDate | null;

  /** The trigger text with no date picked. Default `"Pick a date"`, localized. */
  readonly placeholder?: string;

  /** The trigger's date formatter. Default the locale's short date. */
  readonly format?: (date: Temporal.PlainDate) => string;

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

  /** The required state. Falls back to the surrounding field's `isRequired`. */
  readonly isRequired?: boolean;

  /** The invalid state. Falls back to the surrounding field's `isInvalid`. */
  readonly isInvalid?: boolean;

  /** Whether a × button on the trigger empties the picker. */
  readonly isClearable?: boolean;

  /** The × button's accessible name. Default `"Clear selection"`, localized. */
  readonly clearLabel?: string;

  /** The name of a hidden input that submits the ISO date, empty with none picked. */
  readonly name?: string;

  /** The trigger size. */
  readonly size?: InputSize;

  /** The trigger's id. Default the surrounding field's. */
  readonly id?: string;
}
</script>

<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue';
import { Calendar } from 'lucide-vue-next';
import { formatPlainDate, today } from '../../../foundation/datetime/TemporalExtensions';
import { formatDay, useLocale, useLocaleDefaults } from '../../../foundation/i18n';
import { Placement } from '../../../foundation/primitives';
import { useControlled } from '../../../foundation/state';
import { Popover, PopoverContent } from '../../overlays';
import CalendarPicker from '../calendarPicker/CalendarPicker.vue';
import HiddenFormInput from '../HiddenFormInput.vue';
import PickerTrigger from '../PickerTrigger.vue';
import { TriggerDateFormat } from '../TriggerDateFormat';
import { useFieldControl } from '../UseFieldControl';
import { useNativeFormReset, type FormElementHandle } from '../UseNativeFormReset';

/** Renders a trigger button that opens a popover calendar and shows the picked date. */
defineOptions({ name: 'DatePicker', inheritAttrs: false });

const componentProps = withDefaults(defineProps<DatePickerProps>(), {
  isDateDisabled: undefined,
  /* Explicit `undefined`: Vue casts an absent boolean prop to `false`, which would shadow the field's flag. */
  isDisabled: undefined,
  isReadOnly: undefined,
  isRequired: undefined,
  isInvalid: undefined,
});
const props = useLocaleDefaults(componentProps, 'DatePicker', { placeholder: 'Pick a date' });

const emit = defineEmits<{
  /** Fires when the reader picks a day or clears the pick — the `v-model` half. */
  'update:modelValue': [date: Temporal.PlainDate | null];
}>();

const locale = useLocale();
/* A host: the calendar in the panel must not take the field's id and label too. */
const control = useFieldControl(props, { owned: ['form'], isHost: true, hasReadOnlyHint: true });

const controlled = useControlled<Temporal.PlainDate | null>({
  controlled: () => props.modelValue,
  default: () => props.defaultValue ?? null,
  onChange: (next) => emit('update:modelValue', next),
});
const value = controlled.value;

const open = ref(false);
const trigger = useTemplateRef<{ el: HTMLElement | null }>('trigger');
const formInput = useTemplateRef<FormElementHandle>('formInput');
const formResetRevision = useNativeFormReset(formInput, controlled.reset);

const displayText = computed(() => (value.value ? formatDate(value.value) : props.placeholder));

function formatDate(date: Temporal.PlainDate): string {
  return props.format?.(date) ?? formatDay(date, locale.locale.value, TriggerDateFormat);
}

function onCalendarChange(next: Temporal.PlainDate | null): void {
  if (!control.isInactive) controlled.setValue(next);
}

function onClear(): void {
  if (!control.isInactive) controlled.setValue(null);
}

/** The rendered trigger. */
defineExpose({ el: computed(() => trigger.value?.el ?? null) });
</script>

<template>
  <Popover :key="formResetRevision" v-model:open="open" :placement="Placement.BottomStart" :offset="6">
    <PickerTrigger
      ref="trigger"
      :control="control"
      :size="props.size"
      :icon="Calendar"
      :is-empty="!value"
      :is-clearable="props.isClearable"
      :clear-label="props.clearLabel"
      :class="$attrs.class"
      @clear="onClear"
    >
      {{ displayText }}
    </PickerTrigger>
    <PopoverContent is-bare :aria-label="control.ariaLabel ?? props.placeholder" :aria-labelledby="control.labelledBy">
      <CalendarPicker
        :model-value="value"
        :default-month="value ?? today()"
        :min="props.min"
        :max="props.max"
        :is-date-disabled="props.isDateDisabled"
        :week-starts-on="props.weekStartsOn"
        :is-disabled="control.isInactive"
        @update:model-value="onCalendarChange"
        @select="open = false"
      />
    </PopoverContent>
    <HiddenFormInput ref="formInput" :control="control" :name="props.name" :value="formatPlainDate(value)" />
  </Popover>
</template>
