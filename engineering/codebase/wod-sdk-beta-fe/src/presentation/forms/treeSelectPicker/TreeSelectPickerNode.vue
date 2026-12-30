<script lang="ts">
import type { PickerOptionNode } from '../PickerOption';

/** Defines props for one option of the tree. */
export interface TreeSelectPickerNodeProps {
  /** The option to render: a branch with its children, or a leaf to pick. */
  readonly option: PickerOptionNode;
}
</script>

<script setup lang="ts">
import { TreeViewerGroup, TreeViewerItem } from '../../display';
import PickerOptionContent from '../PickerOptionContent.vue';
import { PickerOptionExtensions } from '../PickerOptionExtensions';

/** Renders a branch with its children, or a leaf, of a `TreeSelectPicker`'s tree. */
defineOptions({ name: 'TreeSelectPickerNode' });

const props = defineProps<TreeSelectPickerNodeProps>();
</script>

<template>
  <TreeViewerGroup
    v-if="PickerOptionExtensions.isBranch(props.option)"
    :value="props.option.value"
    :label="props.option.label"
    :is-disabled="props.option.isDisabled"
  >
    <TreeSelectPickerNode v-for="child in props.option.children" :key="child.value" :option="child" />
  </TreeViewerGroup>
  <TreeViewerItem v-else :value="props.option.value" :is-disabled="props.option.isDisabled">
    <PickerOptionContent :option="props.option" />
  </TreeViewerItem>
</template>
