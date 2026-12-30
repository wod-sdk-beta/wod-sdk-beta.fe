<script lang="ts">
import type { InputSize } from '../InputStyles';
import type { NativeButtonAttributes, NativeTriggerAttributes } from '../NativeElementAttributes';

/** Defines props for the country picker. */
export interface CountryPickerProps extends /* @vue-ignore */ NativeTriggerAttributes {
  /** The ISO 3166-1 alpha-2 code, uppercase, controlled. The `v-model` binding target; `null` selects nothing. */
  readonly modelValue?: string | null;

  /** The initial code when uncontrolled. */
  readonly defaultValue?: string | null;

  /** The codes listed first, in the order given, with a rule before the rest — `['UZ', 'KZ', 'KG']`. */
  readonly preferred?: ReadonlyArray<string>;

  /** The codes to offer. Default every ISO 3166-1 alpha-2 region. Unknown codes are ignored. */
  readonly countries?: ReadonlyArray<string>;

  /** The language the names are written in. Default the nearest locale provider's. */
  readonly locale?: string;

  /** The trigger text with no country picked. Default `"Select a country"`, localized. */
  readonly placeholder?: string;

  /** The search input placeholder. Default `"Search countries…"`, localized. */
  readonly searchPlaceholder?: string;

  /** The text shown when the search matches nothing. Default `"No countries found"`, localized. */
  readonly noResultsLabel?: string;

  /** The size of the closed control. Default `md`. */
  readonly size?: InputSize;

  /** The disabled state. Falls back to the surrounding field's state. */
  readonly isDisabled?: boolean;

  /** Prevents changes while keeping the value submitted. Falls back to the surrounding field's state. */
  readonly isReadOnly?: boolean;

  /** The required state. Falls back to the surrounding field's state. */
  readonly isRequired?: boolean;

  /** The invalid state. Falls back to the surrounding field's state. */
  readonly isInvalid?: boolean;

  /** Whether a × button over the closed control sets the value back to `null`. Default `false`. */
  readonly isClearable?: boolean;

  /** The × button's accessible name. Default `"Clear selection"`, localized. */
  readonly clearLabel?: string;

  /** The hidden input name submitted with the form. */
  readonly name?: string;
}
</script>

<script setup lang="ts">
import { computed } from 'vue';
import { RegionCodes, useLocale, useLocaleDefaults } from '../../../foundation/i18n';
import { useRootAttrs } from '../../../foundation/styles';
import SelectPicker from '../selectPicker/SelectPicker.vue';
import SelectPickerContent from '../selectPicker/SelectPickerContent.vue';
import SelectPickerTrigger from '../selectPicker/SelectPickerTrigger.vue';
import { CountryPickerExtensions, type CountryOption } from './CountryPickerExtensions';
import CountryPickerOptions from './CountryPickerOptions.vue';

/** Renders a searchable picker of countries that stores the code and shows each flag and local name. */
defineOptions({ name: 'CountryPicker', inheritAttrs: false });

const componentProps = withDefaults(defineProps<CountryPickerProps>(), {
  /* Explicit `undefined`: Vue casts an absent boolean prop to `false`, which would shadow the field's flag. */
  isDisabled: undefined,
  isReadOnly: undefined,
  isRequired: undefined,
  isInvalid: undefined,
  isClearable: false,
});
const props = useLocaleDefaults(componentProps, 'CountryPicker', {
  placeholder: 'Select a country',
  searchPlaceholder: 'Search countries…',
  noResultsLabel: 'No countries found',
});

const emit = defineEmits<{
  /** Fires when the reader picks a country, with its uppercase code, or clears it to `null`: the `v-model` half. */
  'update:modelValue': [code: string | null];
}>();

const { rest } = useRootAttrs(undefined, ['form']);
const context = useLocale();

const activeLocale = computed(() => props.locale ?? context.locale.value);

const optionOf = (code: string): CountryOption => CountryPickerExtensions.toOption(code, activeLocale.value);

/** The offered codes: the restriction when given, else every region. */
const offered = computed(() => CountryPickerExtensions.normalizeCodes(props.countries) ?? RegionCodes);

/** The offered countries listed first, in the order given. */
const preferredOptions = computed(() =>
  (CountryPickerExtensions.normalizeCodes(props.preferred) ?? [])
    .filter((code) => offered.value.includes(code))
    .map(optionOf),
);

/** The preferred countries, then the rest ordered by name. */
const options = computed<ReadonlyArray<CountryOption>>(() => {
  const preferredCodes = new Set(preferredOptions.value.map((option) => option.value));
  const others = offered.value.filter((code) => !preferredCodes.has(code));
  return [...preferredOptions.value, ...CountryPickerExtensions.toSortedOptions(others, activeLocale.value)];
});

/** Labels a code the list does not offer, so a value outside `countries` still reads as a country. */
function labelOf(code: string): string | null {
  const option = optionOf(code);
  return option.flag ? String(option.label) : null;
}
</script>

<template>
  <SelectPicker
    :model-value="props.modelValue"
    :default-value="props.defaultValue"
    :options="options"
    :get-option-label="labelOf"
    :placeholder="props.placeholder"
    :size="props.size"
    :name="props.name"
    :form="($attrs as NativeButtonAttributes).form"
    :is-disabled="props.isDisabled"
    :is-read-only="props.isReadOnly"
    :is-required="props.isRequired"
    :is-invalid="props.isInvalid"
    :is-clearable="props.isClearable"
    :clear-label="props.clearLabel"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <SelectPickerTrigger v-bind="rest" :class="$attrs.class" />
    <SelectPickerContent
      is-searchable
      :search-placeholder="props.searchPlaceholder"
      :no-results-label="props.noResultsLabel"
    >
      <CountryPickerOptions :options="options" :preferred-count="preferredOptions.length" />
    </SelectPickerContent>
  </SelectPicker>
</template>
