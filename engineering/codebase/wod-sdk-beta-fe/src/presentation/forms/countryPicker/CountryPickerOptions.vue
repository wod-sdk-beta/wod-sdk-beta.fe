<script lang="ts">
import type { CountryOption } from './CountryPickerExtensions';

/** Defines props for the rows of a `CountryPicker`. */
export interface CountryPickerOptionsProps {
  /** The countries to list, in the order given. */
  readonly options: ReadonlyArray<CountryOption>;

  /** The number of countries before the rule. */
  readonly preferredCount: number;
}
</script>

<script setup lang="ts">
import ListboxPickerSeparator from '../listboxPicker/ListboxPickerSeparator.vue';
import SelectPickerItem from '../selectPicker/SelectPickerItem.vue';
import { useSelectContext } from '../selectPicker/SelectPickerContext';

/** Renders the rows of a `CountryPicker`, with a rule between the preferred ones and the rest. */
defineOptions({ name: 'CountryPickerOptions' });

const props = defineProps<CountryPickerOptionsProps>();

/* `ctx` is a live-getter object: read fields off it, never destructure. */
const ctx = useSelectContext();

/** Reports whether the rule follows a row. A search narrows both sides, so it hides the rule. */
const hasRuleAfter = (index: number): boolean =>
  !ctx.query && index === props.preferredCount - 1 && index < props.options.length - 1;
</script>

<template>
  <template v-for="(option, index) in props.options" :key="option.value">
    <SelectPickerItem :value="option.value" :label="option.label" :search-text="option.searchText">
      <span class="inline-flex min-w-0 items-center gap-2">
        <span aria-hidden="true">{{ option.flag }}</span>
        <span class="truncate">{{ option.name }}</span>
      </span>
    </SelectPickerItem>
    <ListboxPickerSeparator v-if="hasRuleAfter(index)" />
  </template>
</template>
