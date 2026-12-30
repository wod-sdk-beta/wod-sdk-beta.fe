<script lang="ts">
/** Defines props for the animated pane of an expanded branch. */
export interface TreeViewerGroupContentProps {
  /** The nesting depth published to the rows inside. */
  readonly level: number;
}
</script>

<script setup lang="ts">
import { computed, provide, useAttrs, useTemplateRef } from 'vue';
import { OpenState } from '../../../foundation/dom';
import { useRootAttrs } from '../../../foundation/styles';
import { CollapsePaneClass, CollapseTrackClass } from '../collapsibleGroup/CollapsibleGroup.variants';
import { TreeViewerLevelKey, type TreeViewerLevelValue } from './TreeViewerContext';

/** Renders the animating pane of a `TreeViewerGroup`, which grows as the branch expands. */
defineOptions({ name: 'TreeViewerGroupContent', inheritAttrs: false });

defineSlots<{
  /** The nested `TreeViewerGroup` and `TreeViewerItem` children. */
  default(): unknown;
}>();

const props = defineProps<TreeViewerGroupContentProps>();

// `Presence` hands the pane its `data-state`, which arrives in `rest` with the other attributes.
const attrs = useAttrs();
const { classes, rest } = useRootAttrs(() => CollapsePaneClass);
const el = useTemplateRef<HTMLDivElement>('el');

/** Whether the branch is collapsing, so its rows leave the Tab order and the accessibility tree. */
const isClosing = computed(() => attrs['data-state'] === OpenState.Closed);

provide<TreeViewerLevelValue>(TreeViewerLevelKey, {
  get level() {
    return props.level;
  },
});

defineExpose({ el });
</script>

<template>
  <div ref="el" :inert="isClosing" :aria-hidden="isClosing" v-bind="rest" :class="classes">
    <div :class="CollapseTrackClass">
      <ul role="group" class="flex flex-col">
        <slot />
      </ul>
    </div>
  </div>
</template>
