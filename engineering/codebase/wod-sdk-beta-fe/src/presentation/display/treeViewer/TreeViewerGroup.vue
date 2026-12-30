<script lang="ts">
import type { NativeListItemAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for an expandable branch. */
export interface TreeViewerGroupProps extends /* @vue-ignore */ NativeListItemAttributes {
  /** The branch value, the key its expansion is tracked under. */
  readonly value: string;

  /** The branch label; the `label` slot replaces it. */
  readonly label?: string | number;

  /** Whether the branch is disabled. Default `false`. */
  readonly isDisabled?: boolean;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { openState } from '../../../foundation/dom';
import { Presence } from '../../../foundation/primitives';
import { useRootAttrs } from '../../../foundation/styles';
import { useTreeContext, useTreeLevel } from './TreeViewerContext';
import TreeViewerGroupContent from './TreeViewerGroupContent.vue';
import TreeViewerNodeRow from './TreeViewerNodeRow.vue';

/** Renders an expandable branch of a `TreeViewer`. */
defineOptions({ name: 'TreeViewerGroup', inheritAttrs: false });

defineSlots<{
  /** The nested `TreeViewerGroup` and `TreeViewerItem` children. */
  default(): unknown;

  /** The branch label, in place of the `label` prop. */
  label?(): unknown;
}>();

const props = withDefaults(defineProps<TreeViewerGroupProps>(), { label: undefined, isDisabled: false });

const { classes, rest } = useRootAttrs(() => 'list-none');
const el = useTemplateRef<HTMLLIElement>('el');
const tree = useTreeContext();
const treeLevel = useTreeLevel();

const isExpanded = computed(() => tree.expanded.has(props.value));

function activate(): void {
  tree.toggleExpanded(props.value);
}

defineExpose({ el });
</script>

<template>
  <li ref="el" role="presentation" :data-state="openState(isExpanded)" v-bind="rest" :class="classes">
    <TreeViewerNodeRow
      :level="treeLevel.level"
      :is-selected="false"
      :is-expanded="isExpanded"
      has-children
      :is-disabled="isDisabled"
      @activate="activate"
    >
      <slot name="label">{{ label }}</slot>
    </TreeViewerNodeRow>
    <Presence :is-present="isExpanded">
      <TreeViewerGroupContent :level="treeLevel.level + 1">
        <slot />
      </TreeViewerGroupContent>
    </Presence>
  </li>
</template>
