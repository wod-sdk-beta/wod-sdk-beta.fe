<script lang="ts">
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the tree root. */
export interface TreeViewerProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The controlled selected leaf value. */
  readonly modelValue?: string | null;

  /** The initial selected leaf value when uncontrolled. */
  readonly defaultValue?: string | null;

  /** The controlled expanded branch values. */
  readonly expanded?: ReadonlyArray<string>;

  /** The initial expanded branch values when uncontrolled. */
  readonly defaultExpanded?: ReadonlyArray<string>;
}
</script>

<script setup lang="ts">
import { computed, provide, useTemplateRef } from 'vue';
import { resolveElement } from '../../../foundation/dom';
import { RovingFocusGroup, type ComponentElement } from '../../../foundation/primitives';
import { useControlled } from '../../../foundation/state';
import { Orientation, useRootAttrs } from '../../../foundation/styles';
import { TreeViewerKey, type TreeViewerContextValue } from './TreeViewerContext';

/** Renders the tree root that owns selection and expansion for its branches and leaves. */
defineOptions({ name: 'TreeViewer', inheritAttrs: false });

defineSlots<{
  /** The `TreeViewerGroup` and `TreeViewerItem` children. */
  default(): unknown;
}>();

const props = withDefaults(defineProps<TreeViewerProps>(), {
  modelValue: undefined,
  defaultValue: undefined,
  expanded: undefined,
  defaultExpanded: undefined,
});

const emit = defineEmits<{
  /** Fires when the reader selects a leaf, with its value. */
  'update:modelValue': [value: string];

  /** Fires when the reader expands or collapses a branch, with the full expanded list. */
  'update:expanded': [values: ReadonlyArray<string>];
}>();

const { classes, rest } = useRootAttrs(() => 'flex flex-col text-sm');
const el = useTemplateRef<ComponentElement>('el');

const { value: selected, setValue: setSelected } = useControlled<string | null>({
  controlled: () => props.modelValue,
  default: props.defaultValue ?? null,
  // Selecting a leaf is the single writer, so the next value is always a string.
  onChange: (next) => emit('update:modelValue', next as string),
});

const { value: expandedList, setValue: setExpandedList } = useControlled<ReadonlyArray<string>>({
  controlled: () => props.expanded,
  default: props.defaultExpanded ?? [],
  onChange: (next) => emit('update:expanded', next),
});

const expandedSet = computed(() => new Set(expandedList.value));

function toggleExpanded(value: string): void {
  const next = new Set(expandedSet.value);
  if (next.has(value)) next.delete(value);
  else next.add(value);
  setExpandedList(Array.from(next));
}

provide<TreeViewerContextValue>(TreeViewerKey, {
  get selectedValue() {
    return selected.value;
  },
  setSelectedValue: setSelected,
  get expanded() {
    return expandedSet.value;
  },
  toggleExpanded,
});

defineExpose({ el: computed(() => resolveElement(el.value)) });
</script>

<template>
  <RovingFocusGroup ref="el" :orientation="Orientation.Vertical" can-loop role="tree" v-bind="rest" :class="classes">
    <slot />
  </RovingFocusGroup>
</template>
