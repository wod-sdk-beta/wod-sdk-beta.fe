<script lang="ts">
import { Align, type InlineSide } from '../../../foundation/styles';
import type { NativeOrderedListAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the vertical rail of events. */
export interface TimelineProps extends /* @vue-ignore */ NativeOrderedListAttributes {
  /** The side the rail sits on, mirrored in right-to-left. Default `start`. */
  readonly side?: InlineSide;

  /** Sets the rows closer together, for a dense activity feed. Default `false`. */
  readonly isCompact?: boolean;
}
</script>

<script setup lang="ts">
import { provide, useTemplateRef } from 'vue';
import { dataAttr } from '../../../foundation/dom';
import { useRootAttrs } from '../../../foundation/styles';
import { TimelineKey } from './TimelineContext';

/** Renders a vertical rail of `TimelineItem` rows joined by connectors, none under the last. */
defineOptions({ name: 'Timeline', inheritAttrs: false });

defineSlots<{
  /** The `TimelineItem` rows. */
  default(): unknown;
}>();

const props = withDefaults(defineProps<TimelineProps>(), { side: Align.Start, isCompact: false });

const { classes, rest } = useRootAttrs(() => ['flex list-none flex-col', props.side === Align.End && 'items-end']);
const el = useTemplateRef<HTMLOListElement>('el');

provide(TimelineKey, {
  get side() {
    return props.side;
  },
  get isCompact() {
    return props.isCompact;
  },
});

/* In the template the list role is stated, since Safari drops it from a list drawn without markers. */
defineExpose({ el });
</script>

<template>
  <ol ref="el" role="list" :data-compact="dataAttr(props.isCompact)" v-bind="rest" :class="classes">
    <slot />
  </ol>
</template>
