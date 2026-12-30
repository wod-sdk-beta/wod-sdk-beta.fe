<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { useRootAttrs } from '../../../foundation/styles';
import {
  CollapseFadePaneClass,
  CollapseFadeTrackClass,
  CollapsePaneClass,
  CollapseTrackClass,
} from './CollapsibleGroup.variants';
import { useCollapsibleContext } from './CollapsibleGroupContext';

/** Renders the animating pane of a `CollapsibleGroupContent`, which grows and fades in as it opens. */
defineOptions({ name: 'CollapsibleGroupContentInner', inheritAttrs: false });

defineSlots<{
  /** The pane content. */
  default(): unknown;
}>();

const { classes, rest } = useRootAttrs(() => [CollapsePaneClass, CollapseFadePaneClass]);
const context = useCollapsibleContext();
const el = useTemplateRef<HTMLDivElement>('el');

defineExpose({ el });
</script>

<template>
  <div
    ref="el"
    :id="context.contentId"
    role="region"
    :aria-labelledby="context.triggerId"
    :inert="!context.open"
    :aria-hidden="!context.open"
    v-bind="rest"
    :class="classes"
  >
    <div :class="[CollapseTrackClass, CollapseFadeTrackClass]">
      <slot />
    </div>
  </div>
</template>
