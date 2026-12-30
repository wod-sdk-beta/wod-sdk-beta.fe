<script lang="ts">
import type { EqualityComparer } from '../../foundation/collections';
import { AriaAttribute, Key, KeyExtensions } from '../../foundation/dom';
import type { PickerOption } from './PickerOption';

/** Defines props for the popover panel that lists a picker's options. */
export interface PickerListPanelProps {
  /** The id of the list, which the picker's closed control points at. */
  readonly listboxId: string;

  /** The picked value, or the picked set while `isMultiple`. */
  readonly value: unknown;

  /** The rows to draw, already narrowed by the search. Omit them while the default slot holds the rows. */
  readonly options?: ReadonlyArray<PickerOption>;

  /** Whether the search leaves no row, drawn or slotted. */
  readonly isEmpty: boolean;

  /** Compares two values other than `null`. Default `Equality.strictEquals`. */
  readonly isEqual?: EqualityComparer<unknown>;

  /** Whether a pick toggles one member of a set. Default `false`. */
  readonly isMultiple?: boolean;

  /** Whether the rows cannot be picked. Default `false`. */
  readonly isLocked?: boolean;

  /** Whether a search box lies over the rows. Default `false`. */
  readonly isSearchable?: boolean;

  /** The search box's placeholder and accessible name. Default `"Search…"`, localized. */
  readonly searchPlaceholder?: string;

  /** The searched text. The `v-model:query` binding target. */
  readonly query: string;

  /** The text shown while `isEmpty`. Default `"No results"`, localized. */
  readonly noResultsLabel?: string | number;

  /** The text shown over the rows while they are on their way, in place of `noResultsLabel`. */
  readonly loadingLabel?: string;

  /** Whether the panel is as wide as the closed control and truncates long rows. Default `false`. */
  readonly hasTriggerWidth?: boolean;
}

/** Contains the keys the search box hands to the list; every other key edits the query. */
const ListKeys: ReadonlySet<string> = new Set([
  Key.ArrowDown,
  Key.ArrowUp,
  Key.Home,
  Key.End,
  Key.PageDown,
  Key.PageUp,
  Key.Enter,
]);
</script>

<script setup lang="ts">
import { computed, shallowRef, useTemplateRef, type AriaAttributes } from 'vue';
import { Loader2 } from 'lucide-vue-next';
import { useLocaleDefaults } from '../../foundation/i18n';
import { Padding, Radius, Size, SurfaceVariant } from '../../foundation/styles';
import { PopoverContent } from '../overlays';
import ListboxPicker from './listboxPicker/ListboxPicker.vue';
import ListboxPickerEmpty from './listboxPicker/ListboxPickerEmpty.vue';
import ListboxPickerItem from './listboxPicker/ListboxPickerItem.vue';
import PickerOptionContent from './PickerOptionContent.vue';
import { PickerOptionExtensions } from './PickerOptionExtensions';
import SearchInput from './searchInput/SearchInput.vue';
import { useActiveDescendant } from './UseActiveDescendant';

/** Renders the panel under a picker's closed control: a search box when asked, the rows, and a text for none. */
defineOptions({ name: 'PickerListPanel', inheritAttrs: false });

const props = defineProps<PickerListPanelProps>();
/* The texts of `SelectPickerContent`, which every picker with a panel shares. */
const texts = useLocaleDefaults(props, 'SelectPickerContent', {
  searchPlaceholder: 'Search…',
  noResultsLabel: 'No results',
});

const emit = defineEmits<{
  /** Fires when the reader edits the search. */
  'update:query': [query: string];
  /** Fires when the list asks for a new value: the picked one, or the whole set while `isMultiple`. */
  'update:value': [value: unknown];
  /** Fires on every accepted activation of a row, the picked one's too. */
  select: [value: unknown];
  /** Fires when another row is highlighted, with its id. */
  'active-change': [id: string | null];
}>();

const slots = defineSlots<{
  /** The rows, in place of the ones drawn from `options`. */
  default?(): unknown;
  /** Replaces the content of a row drawn from `options`. */
  option?(props: { option: PickerOption }): unknown;
}>();

const list = useTemplateRef<{ el: HTMLElement | null }>('list');

const searchBox = useTemplateRef<{ el: HTMLElement | null }>('searchBox');

/** The id of the highlighted row, which the search box announces. */
const activeId = shallowRef<string | null>(null);
useActiveDescendant(() => searchBox.value?.el, activeId);

function onActiveChange(id: string | null): void {
  activeId.value = id;
  emit('active-change', id);
}

/** Sends a navigation key on to the list; the focus and every other key stay in the search box. */
function onSearchKeydown(event: KeyboardEvent): void {
  const target = list.value?.el;
  const isModified = event.shiftKey || event.ctrlKey || event.metaKey || event.altKey;
  if (isModified || KeyExtensions.isComposing(event) || !ListKeys.has(event.key) || !target) return;
  event.preventDefault();
  target.dispatchEvent(new KeyboardEvent('keydown', { key: event.key, bubbles: true, cancelable: true }));
}

const panelClass = computed(() => [
  'overflow-hidden',
  /* The first child of a row is its text in a slotted row; `data-option-text` marks it in a drawn one. */
  props.hasTriggerWidth
    ? 'w-(--anchor-width) [&_[data-listbox-item-content]>:first-child]:truncate [&_[data-option-text]]:truncate'
    : 'w-auto min-w-(--anchor-width)',
]);
</script>

<template>
  <PopoverContent :padding="Padding.None" v-bind="$attrs" :class="[panelClass, $attrs.class]">
    <div v-if="props.isSearchable" class="border-b border-border p-1">
      <SearchInput
        ref="searchBox"
        :size="Size.Sm"
        autofocus
        role="combobox"
        aria-expanded="true"
        aria-autocomplete="list"
        :aria-controls="props.listboxId"
        :aria-label="texts.searchPlaceholder"
        :placeholder="texts.searchPlaceholder"
        :model-value="props.query"
        class="rounded-sm"
        @update:model-value="emit('update:query', $event)"
        @keydown="onSearchKeydown"
      />
    </div>
    <ListboxPicker
      ref="list"
      :id="props.listboxId"
      :aria-label="($attrs as AriaAttributes)[AriaAttribute.Label]"
      :aria-labelledby="($attrs as AriaAttributes)[AriaAttribute.LabelledBy]"
      :model-value="props.value"
      :is-multiple="props.isMultiple"
      :is-equal="props.isEqual"
      :is-disabled="props.isLocked"
      :variant="SurfaceVariant.Flat"
      :radius="Radius.None"
      :tabindex="props.isSearchable ? -1 : 0"
      @update:model-value="emit('update:value', $event)"
      @select="emit('select', $event)"
      @active-change="onActiveChange"
    >
      <!-- A row the highlight skips, since a listbox holds nothing else. -->
      <div
        v-if="props.loadingLabel !== undefined"
        role="option"
        aria-disabled="true"
        :aria-selected="false"
        class="flex items-center gap-2 px-2 py-2 text-sm text-subtle-foreground"
      >
        <Loader2 class="size-4 animate-spin" />
        <span>{{ props.loadingLabel }}</span>
      </div>
      <slot v-if="slots.default" />
      <template v-else>
        <ListboxPickerItem
          v-for="(option, index) in props.options"
          :key="PickerOptionExtensions.keyOf(option, index)"
          :value="option.value"
          :search-text="option.searchText"
          :is-disabled="option.isDisabled"
        >
          <slot name="option" :option="option"><PickerOptionContent :option="option" /></slot>
        </ListboxPickerItem>
      </template>
      <ListboxPickerEmpty v-if="props.loadingLabel === undefined && props.isEmpty">
        {{ texts.noResultsLabel }}
      </ListboxPickerEmpty>
    </ListboxPicker>
  </PopoverContent>
</template>
