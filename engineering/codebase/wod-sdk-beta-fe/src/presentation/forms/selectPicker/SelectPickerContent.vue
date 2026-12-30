<script lang="ts">
import type { SurfaceElevation, SurfacePadding, SurfaceRadius, Tone, SurfaceVariant } from '../../../foundation/styles';
import type { PickerOption } from '../PickerOption';
import type { NativeElementAttributes } from '../NativeElementAttributes';

/** Defines props for the select picker's panel; an omitted search or width prop takes the root's. */
export interface SelectPickerContentProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The visual recipe. */
  readonly variant?: SurfaceVariant;

  /** The color tone the recipe is tinted with. */
  readonly tone?: Tone;

  /** The corner rounding. */
  readonly radius?: SurfaceRadius;

  /** The inner spacing step. Default `none`. */
  readonly padding?: SurfacePadding;

  /** The shadow depth. */
  readonly elevation?: SurfaceElevation;

  /** Whether the panel has a search box over its rows. Default `false`. */
  readonly isSearchable?: boolean;

  /** The search box's placeholder and accessible name. Default `"Search…"`, localized. */
  readonly searchPlaceholder?: string;

  /** The text shown when the search matches nothing. Default `"No results"`, localized. */
  readonly noResultsLabel?: string | number;

  /** Whether the panel is as wide as the trigger and truncates long rows. Default `false`. */
  readonly hasTriggerWidth?: boolean;
}
</script>

<script setup lang="ts">
import { computed } from 'vue';
import { useLocale } from '../../../foundation/i18n';
import { Padding } from '../../../foundation/styles';
import { OptionCollection } from '../OptionCollection';
import { OptionSearchExtensions } from '../OptionSearchExtensions';
import PickerListPanel from '../PickerListPanel.vue';
import { usePanelName } from '../UsePanelName';
import { useSelectContext } from './SelectPickerContext';

/** Renders the panel below the trigger: the root's `options` as rows, or the rows in its slot. */
defineOptions({ name: 'SelectPickerContent', inheritAttrs: false });

const props = withDefaults(defineProps<SelectPickerContentProps>(), {
  /* Explicit `undefined`: Vue casts an absent boolean prop to `false`, which would shadow the root's. */
  isSearchable: undefined,
  hasTriggerWidth: undefined,
});

const slots = defineSlots<{
  /** The rows, in place of the root's `options`: `SelectPickerItem`, `ListboxPickerGroup`, `ListboxPickerSeparator`. */
  default?(): unknown;
  /** Replaces the content of a row drawn from the root's `options`. */
  option?(props: { option: PickerOption }): unknown;
}>();

/* `ctx` is a live-getter object: read fields off it, never destructure. */
const ctx = useSelectContext();
const locale = useLocale();
const name = usePanelName(ctx.control, () => (ctx.open ? ctx.triggerEl.value : null));

/** The root's options and the mounted rows that hold the searched text. */
const matches = computed(() => OptionSearchExtensions.filter(ctx.items, ctx.query, locale.locale.value));
const isEmpty = computed(() => matches.value.length === 0);
</script>

<template>
  <!-- Slotted rows are not read here: a row that registers would render the slot again, and with it the row. -->
  <PickerListPanel
    :variant="props.variant"
    :tone="props.tone"
    :radius="props.radius"
    :padding="props.padding ?? Padding.None"
    :elevation="props.elevation"
    v-bind="{ ...name, ...$attrs }"
    :listbox-id="ctx.listboxId"
    :value="ctx.value"
    :options="slots.default ? undefined : matches"
    :is-empty="isEmpty"
    :is-equal="ctx.isEqual"
    :is-locked="!ctx.isEditable"
    :is-searchable="props.isSearchable ?? ctx.partDefaults.isSearchable"
    :search-placeholder="props.searchPlaceholder ?? ctx.partDefaults.searchPlaceholder"
    :no-results-label="props.noResultsLabel ?? ctx.partDefaults.noResultsLabel"
    :loading-label="ctx.isLoading ? ctx.loadingLabel : undefined"
    :query="ctx.query"
    :has-trigger-width="props.hasTriggerWidth ?? ctx.partDefaults.hasTriggerWidth"
    @update:query="ctx.setQuery"
    @select="ctx.select"
    @active-change="ctx.setActiveDescendant"
  >
    <template v-if="slots.default" #default><slot /></template>
    <template v-if="slots.option" #option="row"><slot name="option" :option="row.option" /></template>
  </PickerListPanel>
  <!-- The closed panel's rows, mounted off-document so the trigger can label the picked one before the first open. -->
  <OptionCollection v-if="slots.default" :is-active="!ctx.open && ctx.needsOptionCollection"><slot /></OptionCollection>
</template>
