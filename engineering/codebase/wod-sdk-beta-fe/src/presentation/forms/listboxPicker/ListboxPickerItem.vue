<script lang="ts">
import type { ListboxPickerIndicator } from './ListboxPickerContext';
import type { NativeElementAttributes } from '../NativeElementAttributes';

/** Defines props for one row of a listbox. */
export interface ListboxPickerItemProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The value a pick sets, compared with the listbox's `isEqual`. */
  readonly value: unknown;

  /** The text type-to-select matches. Default the text the row shows. */
  readonly searchText?: string;

  /** Whether the row is listed but cannot be picked. Default `false`. */
  readonly isDisabled?: boolean;

  /** The mark of the picked row. Default the listbox's. */
  readonly indicator?: ListboxPickerIndicator;
}
</script>

<script setup lang="ts">
import { computed, onBeforeUnmount, useTemplateRef, watch } from 'vue';
import { Check } from 'lucide-vue-next';
import { useId } from '../../../foundation/identifiers';
import { cn, useRootAttrs } from '../../../foundation/styles';
import { listboxItemVariants, ListboxPickerItemState } from './ListboxPicker.variants';
import { useListboxContext, ListboxPickerIndicator as ListboxPickerIndicatorValue } from './ListboxPickerContext';

/** Renders one row to pick, with a check, checkbox, radio or dot as its mark. */
defineOptions({ name: 'ListboxPickerItem', inheritAttrs: false });

const props = withDefaults(defineProps<ListboxPickerItemProps>(), { isDisabled: false });

defineSlots<{
  /** The content of the row, between a leading mark and a trailing one. */
  default(): unknown;
}>();

/* `ctx` is a live-getter object: read fields off it, never destructure. */
const ctx = useListboxContext();

const id = useId();

/* Immediate, so the row is known before the list highlights its first one on mount. */
watch(
  () => ({ value: props.value, searchText: props.searchText, isDisabled: props.isDisabled }),
  (row) => ctx.registerItem({ id, ...row }),
  { immediate: true },
);
onBeforeUnmount(() => ctx.unregisterItem(id));

const indicator = computed(() => props.indicator ?? ctx.indicator);
const isSelected = computed(() => ctx.values.some((v) => ctx.isEqual(v, props.value)));
const isActive = computed(() => ctx.activeId === id);

const state = computed<ListboxPickerItemState>(() => {
  if (props.isDisabled || ctx.isDisabled) return ListboxPickerItemState.Disabled;
  if (isSelected.value) return ListboxPickerItemState.Selected;
  if (isActive.value) return ListboxPickerItemState.Active;
  return ListboxPickerItemState.Default;
});

function onClick(event: MouseEvent): void {
  if (event.defaultPrevented || props.isDisabled || ctx.isDisabled) return;
  ctx.onItemSelect(props.value);
}

function onPointerEnter(): void {
  if (!props.isDisabled && !ctx.isDisabled) ctx.setActiveId(id);
}

const { classes, rest } = useRootAttrs(() => listboxItemVariants({ state: state.value }));

const root = useTemplateRef<HTMLDivElement>('root');

/** The rendered row. */
defineExpose({ el: root });
</script>

<template>
  <div
    ref="root"
    :id="id"
    role="option"
    :aria-selected="isSelected"
    :aria-disabled="props.isDisabled || ctx.isDisabled || undefined"
    :data-active="isActive ? '' : undefined"
    :data-selected="isSelected ? '' : undefined"
    :data-disabled="props.isDisabled ? '' : undefined"
    :class="classes"
    v-bind="rest"
    @click="onClick"
    @pointerenter="onPointerEnter"
  >
    <span
      v-if="indicator === ListboxPickerIndicatorValue.Checkbox"
      aria-hidden="true"
      :class="
        cn(
          'flex size-4 shrink-0 items-center justify-center rounded-sm border',
          isSelected ? 'border-primary bg-primary text-primary-foreground' : 'border-border',
        )
      "
    >
      <Check v-if="isSelected" class="size-3" />
    </span>
    <span
      v-else-if="indicator === ListboxPickerIndicatorValue.Radio"
      aria-hidden="true"
      :class="
        cn(
          'flex size-4 shrink-0 items-center justify-center rounded-full border',
          isSelected ? 'border-primary' : 'border-border',
        )
      "
    >
      <span v-if="isSelected" class="size-2 rounded-full bg-primary" />
    </span>
    <span
      v-else-if="indicator === ListboxPickerIndicatorValue.Dot"
      aria-hidden="true"
      :class="cn('size-1.5 shrink-0 rounded-full', isSelected ? 'bg-primary' : 'bg-transparent')"
    />

    <!-- A panel as wide as its trigger truncates the text through `data-listbox-item-content`. -->
    <span data-listbox-item-content class="flex min-w-0 flex-1 items-center gap-2">
      <slot />
    </span>

    <Check
      v-if="indicator === ListboxPickerIndicatorValue.Check && isSelected"
      :class="cn('size-4 shrink-0', !ctx.isMultiple && 'opacity-80')"
    />
  </div>
</template>
