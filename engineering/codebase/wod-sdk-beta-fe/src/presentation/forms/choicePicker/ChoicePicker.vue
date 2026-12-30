<script lang="ts">
import type { PickerOption } from '../PickerOption';
import type { SelectPickerProps } from '../selectPicker';
import type { InputSize } from '../InputStyles';
import type { NativeButtonAttributes, NativeTriggerAttributes } from '../NativeElementAttributes';

/** Defines one choice of a `ChoicePicker`. */
export interface ChoicePickerChoice<TValue extends string = string> {
  /** The value the picker holds and emits. */
  readonly value: TValue;

  /** The words in the list and in the closed picker. */
  readonly label: string;

  /** The words typeahead and search match. Default the label. */
  readonly searchText?: string;

  /** A word about the choice, shown after its label in the open list only. */
  readonly note?: string;
}

/** Defines props for the choice picker. */
export interface ChoicePickerProps<TValue extends string = string>
  extends
    Pick<SelectPickerProps<string>, 'id' | 'name' | 'isDisabled' | 'isReadOnly' | 'isRequired' | 'isInvalid'>,
    /* @vue-ignore */ Omit<NativeTriggerAttributes, 'id' | 'name'> {
  /** The chosen value, controlled: the `v-model` target. */
  readonly modelValue: TValue;

  /** The choices, in the order the list shows them. */
  readonly choices: ReadonlyArray<ChoicePickerChoice<TValue>>;

  /** What is being chosen: the accessible name of the picker and its list. Default the surrounding field's label. */
  readonly label?: string;

  /** The size of the closed picker. Default `md`. */
  readonly size?: InputSize;

  /** Puts a search box over the list. */
  readonly isSearchable?: boolean;

  /** Locks the open list to the width of the closed picker. */
  readonly hasTriggerWidth?: boolean;

  /** Shown while no choice holds the value; without it such a value shows as it is. */
  readonly placeholder?: string;
}
</script>

<script setup lang="ts" generic="TValue extends string">
import { computed } from 'vue';
import { useRootAttrs } from '../../../foundation/styles';
import SelectPicker from '../selectPicker/SelectPicker.vue';
import SelectPickerContent from '../selectPicker/SelectPickerContent.vue';
import SelectPickerTrigger from '../selectPicker/SelectPickerTrigger.vue';

/** Renders a list to pick one value from, built from its choices; the closed control shows the picked one. */
defineOptions({ name: 'ChoicePicker', inheritAttrs: false });

const props = withDefaults(defineProps<ChoicePickerProps<TValue>>(), {
  /* Explicit `undefined`: each flag falls back to the field. */
  isDisabled: undefined,
  isReadOnly: undefined,
  isRequired: undefined,
  isInvalid: undefined,
  isSearchable: false,
  hasTriggerWidth: false,
});

const emit = defineEmits<{
  /** Fires with a picked value that differs from the held one; never with an empty value. */
  'update:modelValue': [value: TValue];
}>();

const { classes: triggerClass, rest: triggerAttrs } = useRootAttrs(() => 'min-w-0', ['form']);

/** The value the control shows: none, so the placeholder shows, when it has one and no choice holds the value. */
const shownValue = computed(() =>
  props.placeholder !== undefined && !props.choices.some((choice) => choice.value === props.modelValue)
    ? null
    : props.modelValue,
);

/** Emits the picked value, unless it is already the held one. */
function handlePick(value: TValue): void {
  if (value !== props.modelValue) emit('update:modelValue', value);
}

const noteOf = (option: PickerOption): string | undefined => (option as ChoicePickerChoice).note;
</script>

<template>
  <SelectPicker
    :id="props.id"
    :name="props.name"
    :form="($attrs as NativeButtonAttributes).form"
    :model-value="shownValue"
    :options="props.choices"
    :size="props.size"
    :placeholder="props.placeholder"
    :is-searchable="props.isSearchable"
    :has-trigger-width="props.hasTriggerWidth"
    :is-disabled="props.isDisabled"
    :is-read-only="props.isReadOnly"
    :is-required="props.isRequired"
    :is-invalid="props.isInvalid"
    :aria-label="props.label"
    @update:model-value="handlePick"
  >
    <SelectPickerTrigger v-bind="triggerAttrs" :class="triggerClass" />
    <!-- A window as low as a phone on its side has no room for the list's own height. -->
    <SelectPickerContent class="[@media(max-height:499px)]:[&_[role=listbox]]:max-h-40">
      <template #option="{ option }">
        {{ option.label }}<span v-if="noteOf(option)" class="text-muted-foreground"> · {{ noteOf(option) }}</span>
      </template>
    </SelectPickerContent>
  </SelectPicker>
</template>
