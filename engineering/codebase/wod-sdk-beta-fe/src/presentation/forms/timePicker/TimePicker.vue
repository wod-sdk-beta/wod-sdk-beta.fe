<script lang="ts">
import type { Temporal } from 'temporal-polyfill';
import type { InputSize } from '../InputStyles';
import type { NativeTriggerAttributes } from '../NativeElementAttributes';

/** Defines props for the time picker. */
export interface TimePickerProps extends /* @vue-ignore */ NativeTriggerAttributes {
  /** The picked time, controlled. The `v-model` binding target; `null` picks nothing. */
  readonly modelValue?: Temporal.PlainTime | null;

  /** The initial time when uncontrolled. */
  readonly defaultValue?: Temporal.PlainTime | null;

  /** The minute interval offered. Default 5. */
  readonly minuteStep?: number;

  /** The earliest time of day allowed, inclusive. */
  readonly min?: Temporal.PlainTime | null;

  /** The latest time of day allowed, inclusive. */
  readonly max?: Temporal.PlainTime | null;

  /** The trigger text with no time picked. Default `"Pick a time"`, localized. */
  readonly placeholder?: string;

  /** The trigger's time formatter. Default the locale's hours and minutes. */
  readonly format?: (time: Temporal.PlainTime) => string;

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

  /** The name of a hidden input that submits `HH:MM`, empty with none picked. */
  readonly name?: string;

  /** The trigger size. */
  readonly size?: InputSize;

  /** The trigger's id. Default the surrounding field's. */
  readonly id?: string;
}
</script>

<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue';
import { Clock } from 'lucide-vue-next';
import { isTimeInBounds } from '../../../foundation/datetime/TemporalExtensions';
import { useLocale, useLocaleDefaults } from '../../../foundation/i18n';
import { Placement } from '../../../foundation/primitives';
import { useControlled } from '../../../foundation/state';
import { Popover, PopoverContent } from '../../overlays';
import HiddenFormInput from '../HiddenFormInput.vue';
import PickerTrigger from '../PickerTrigger.vue';
import TimeColumns from '../TimeColumns.vue';
import { useFieldControl } from '../UseFieldControl';
import { useNativeFormReset, type FormElementHandle } from '../UseNativeFormReset';

/** Renders a trigger button that opens popover hour and minute columns and shows the picked time. */
defineOptions({ name: 'TimePicker', inheritAttrs: false });

const componentProps = withDefaults(defineProps<TimePickerProps>(), {
  minuteStep: 5,
  /* Explicit `undefined`: Vue casts an absent boolean prop to `false`, which would shadow the field's flag. */
  isDisabled: undefined,
  isReadOnly: undefined,
  isRequired: undefined,
  isInvalid: undefined,
});
const props = useLocaleDefaults(componentProps, 'TimePicker', { placeholder: 'Pick a time' });

const emit = defineEmits<{
  /** Fires when the reader picks an hour or a minute, or clears the pick — the `v-model` half. */
  'update:modelValue': [time: Temporal.PlainTime | null];
}>();

const locale = useLocale();
const control = useFieldControl(props, { owned: ['form'], hasReadOnlyHint: true });

const controlled = useControlled<Temporal.PlainTime | null>({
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
  const time = value.value;
  if (!time) return props.placeholder;
  return props.format?.(time) ?? time.toLocaleString(locale.locale.value, { hour: '2-digit', minute: '2-digit' });
});

const hiddenValue = computed(() => value.value?.toString({ smallestUnit: 'minute' }) ?? null);

/** Takes a pick from the columns; the panel stays open, since the hour and the minute are two picks. */
function onColumnsChange(next: Temporal.PlainTime): void {
  if (control.isInactive || !isTimeInBounds(next, props.min, props.max)) return;
  controlled.setValue(next);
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
      :icon="Clock"
      :is-empty="!value"
      :is-clearable="props.isClearable"
      :clear-label="props.clearLabel"
      :class="$attrs.class"
      @clear="onClear"
    >
      {{ displayText }}
    </PickerTrigger>
    <PopoverContent is-bare :aria-label="control.ariaLabel ?? props.placeholder" :aria-labelledby="control.labelledBy">
      <TimeColumns
        :is-disabled="control.isInactive"
        :min="props.min"
        :max="props.max"
        :model-value="value"
        :minute-step="props.minuteStep"
        @update:model-value="onColumnsChange"
      />
    </PopoverContent>
    <HiddenFormInput ref="formInput" :control="control" :name="props.name" :value="hiddenValue" />
  </Popover>
</template>
