<script lang="ts">
import { PeriodExtensions, PeriodKind } from './PeriodExtensions';
import type { InputSize } from './InputStyles';

/** Defines props for the trigger and popover `MonthPicker` and `YearPicker` share, in period-index space. */
export interface PeriodPickerProps {
  /** Months or years. */
  readonly kind: PeriodKind;

  /** The picked index, controlled; `null` picks nothing, `undefined` leaves it uncontrolled. */
  readonly modelValue?: number | null;

  /** The initial index when uncontrolled. */
  readonly defaultValue?: number | null;

  /** The lowest selectable index. */
  readonly min?: number | null;

  /** The highest selectable index. */
  readonly max?: number | null;

  /** The custom per-cell disable predicate. */
  readonly isIndexDisabled?: (index: number) => boolean;

  /** The trigger's formatter. Default the localized month and year, or the year. */
  readonly formatIndex?: (index: number) => string;

  /** The hidden input's serializer. */
  readonly serializeIndex: (index: number) => string;

  /** The trigger text with nothing picked. */
  readonly placeholder: string;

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

  /** The name of a hidden input that submits the serialized value, empty with none picked. */
  readonly name?: string;
}
</script>

<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue';
import { Calendar } from 'lucide-vue-next';
import { formatMonthYear, useLocale } from '../../foundation/i18n';
import { Placement } from '../../foundation/primitives';
import { useControlled } from '../../foundation/state';
import { Popover, PopoverContent } from '../overlays';
import HiddenFormInput from './HiddenFormInput.vue';
import PeriodGrid from './PeriodGrid.vue';
import PickerTrigger from './PickerTrigger.vue';
import { useFieldControl } from './UseFieldControl';
import { useNativeFormReset, type FormElementHandle } from './UseNativeFormReset';

/** Renders a trigger that opens a popover period grid and shows the picked month or year. */
defineOptions({ name: 'PeriodPicker', inheritAttrs: false });

const props = withDefaults(defineProps<PeriodPickerProps>(), {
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

const emit = defineEmits<{
  /** Fires when the reader picks a cell or clears the pick — the `v-model` half. */
  'update:modelValue': [index: number | null];
}>();

const locale = useLocale();
const control = useFieldControl(props, { owned: ['form'], hasReadOnlyHint: true });

const controlled = useControlled<number | null>({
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
  const index = value.value;
  if (index === null) return props.placeholder;
  if (props.formatIndex) return props.formatIndex(index);
  const language = locale.locale.value;
  if (props.kind === PeriodKind.Month) return formatMonthYear(PeriodExtensions.monthAt(index), language);
  return PeriodExtensions.startDate(props.kind, index).toLocaleString(language, { year: 'numeric' });
});

const initialIndex = computed(() => value.value ?? PeriodExtensions.currentIndex(props.kind));
const hiddenValue = computed(() => (value.value === null ? null : props.serializeIndex(value.value)));

function onActivate(index: number): void {
  if (control.isInactive) return;
  controlled.setValue(index);
  open.value = false;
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
      :is-empty="value === null"
      :is-clearable="props.isClearable"
      :clear-label="props.clearLabel"
      :class="$attrs.class"
      @clear="onClear"
    >
      {{ displayText }}
    </PickerTrigger>
    <PopoverContent is-bare :aria-label="control.ariaLabel ?? props.placeholder" :aria-labelledby="control.labelledBy">
      <PeriodGrid
        :kind="props.kind"
        :selected-index="value"
        :initial-index="initialIndex"
        :min="props.min"
        :max="props.max"
        :is-index-disabled="props.isIndexDisabled"
        @activate="onActivate"
      />
    </PopoverContent>
    <HiddenFormInput ref="formInput" :control="control" :name="props.name" :value="hiddenValue" />
  </Popover>
</template>
