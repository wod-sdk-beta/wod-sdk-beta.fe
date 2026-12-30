<script lang="ts">
import type { NativeListItemAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for a selectable leaf. */
export interface TreeViewerItemProps extends /* @vue-ignore */ NativeListItemAttributes {
  /** The leaf value, the key selection is tracked under. */
  readonly value: string;

  /** Whether the leaf is disabled. Default `false`. */
  readonly isDisabled?: boolean;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { useRootAttrs } from '../../../foundation/styles';
import { useTreeContext, useTreeLevel } from './TreeViewerContext';
import TreeViewerNodeRow from './TreeViewerNodeRow.vue';

/** Renders a selectable leaf of a `TreeViewer`. */
defineOptions({ name: 'TreeViewerItem', inheritAttrs: false });

defineSlots<{
  /** The leaf label. */
  default(): unknown;
}>();

const props = withDefaults(defineProps<TreeViewerItemProps>(), { isDisabled: false });

const { classes, rest } = useRootAttrs(() => 'list-none');
const el = useTemplateRef<HTMLLIElement>('el');
const tree = useTreeContext();
const treeLevel = useTreeLevel();

const isSelected = computed(() => tree.selectedValue === props.value);

function activate(): void {
  tree.setSelectedValue(props.value);
}

defineExpose({ el });
</script>

<template>
  <li ref="el" role="presentation" v-bind="rest" :class="classes">
    <TreeViewerNodeRow
      :level="treeLevel.level"
      :is-selected="isSelected"
      :has-children="false"
      :is-disabled="isDisabled"
      @activate="activate"
    >
      <slot />
    </TreeViewerNodeRow>
  </li>
</template>
