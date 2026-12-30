<script lang="ts">
import type { Temporal } from 'temporal-polyfill';
import type { Weekday } from '../../../foundation/datetime/Weekday';
import type { DateRange } from '../rangeCalendarPicker';
import type { InputSize } from '../InputStyles';
import type { NativeTriggerAttributes } from '../NativeElementAttributes';

/** Defines props for the date range picker. */
export interface DateRangePickerProps extends /* @vue-ignore */ NativeTriggerAttributes {
  /** The picked range, controlled. The `v-model` binding target; `null` picks nothing. */
  readonly modelValue?: DateRange | null;

  /** The initial range when uncontrolled. */
  readonly defaultValue?: DateRange | null;

  /** The trigger text with no range picked. Default `"Pick a range"`, localized. */
  readonly placeholder?: string;

  /** The trigger's formatter of one end. Default the locale's short date. */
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

  /** The name stem of two hidden inputs, `{name}_start` and `{name}_end`, that submit the ISO dates. */
  readonly name?: string;

  /** The trigger size. */
  readonly size?: InputSize;

  /** The trigger's id. Default the surrounding field's. */
  readonly id?: string;
}

/** @internal The suffix of the hidden input that submits the first day. */
const StartNameSuffix = '_start';

/** @internal The suffix of the hidden input that submits the last day. */
const EndNameSuffix = '_end';
</script>

<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue';
import { Calendar } from 'lucide-vue-next';
import { formatPlainDate, today } from '../../../foundation/datetime/TemporalExtensions';
import { formatDay, useLocale, useLocaleDefaults } from '../../../foundation/i18n';
import { Placement } from '../../../foundation/primitives';
import { useControlled } from '../../../foundation/state';
import { Popover, PopoverContent } from '../../overlays';
import HiddenFormInput from '../HiddenFormInput.vue';
import PickerTrigger from '../PickerTrigger.vue';
import RangeCalendarPicker from '../rangeCalendarPicker/RangeCalendarPicker.vue';
import { TriggerDateFormat } from '../TriggerDateFormat';
import { useFieldControl } from '../UseFieldControl';
import { useNativeFormReset, type FormElementHandle } from '../UseNativeFormReset';

/** Renders a trigger button that opens a popover range calendar and closes once both ends are set. */
defineOptions({ name: 'DateRangePicker', inheritAttrs: false });

const componentProps = withDefaults(defineProps<DateRangePickerProps>(), {
  isDateDisabled: undefined,
  /* Explicit `undefined`: Vue casts an absent boolean prop to `false`, which would shadow the field's flag. */
  isDisabled: undefined,
  isReadOnly: undefined,
  isRequired: undefined,
  isInvalid: undefined,
});
const props = useLocaleDefaults(componentProps, 'DateRangePicker', { placeholder: 'Pick a range' });

const emit = defineEmits<{
  /** Fires when a click completes or clears the range — the `v-model` half. */
  'update:modelValue': [range: DateRange | null];
}>();

const locale = useLocale();
/* A host: the calendar in the panel must not take the field's id and label too. */
const control = useFieldControl(props, { owned: ['form'], isHost: true, hasReadOnlyHint: true });

const controlled = useControlled<DateRange | null>({
  controlled: () => props.modelValue,
  default: () => props.defaultValue ?? null,
  onChange: (next) => emit('update:modelValue', next),
});
const value = controlled.value;

const open = ref(false);
const trigger = useTemplateRef<{ el: HTMLElement | null }>('trigger');
const formInput = useTemplateRef<FormElementHandle>('formInput');
const formResetRevision = useNativeFormReset(formInput, controlled.reset);

const displayText = computed(() => {
  const range = value.value;
  return range ? `${formatDate(range.start)} → ${formatDate(range.end)}` : props.placeholder;
});

function formatDate(date: Temporal.PlainDate): string {
  return props.format?.(date) ?? formatDay(date, locale.locale.value, TriggerDateFormat);
}

/** Takes the range; the pick that completes it closes the panel, while the first one clears it. */
function onCalendarChange(next: DateRange | null): void {
  if (control.isInactive) return;
  controlled.setValue(next);
  if (next) open.value = false;
}

function onClear(): void {
  if (!control.isInactive) controlled.setValue(null);
}

/** Returns the name one end submits under; none without a `name`. */
function endName(suffix: string): string | undefined {
  return props.name ? `${props.name}${suffix}` : undefined;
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
      <RangeCalendarPicker
        :model-value="value"
        :default-month="value?.start ?? today()"
        :min="props.min"
        :max="props.max"
        :is-date-disabled="props.isDateDisabled"
        :week-starts-on="props.weekStartsOn"
        :is-disabled="control.isInactive"
        @update:model-value="onCalendarChange"
      />
    </PopoverContent>
    <HiddenFormInput
      ref="formInput"
      :control="control"
      :name="endName(StartNameSuffix)"
      :value="formatPlainDate(value?.start)"
    />
    <HiddenFormInput :control="control" :name="endName(EndNameSuffix)" :value="formatPlainDate(value?.end)" />
  </Popover>
</template>
