<script lang="ts">
import { Tone } from '../../../foundation/styles';
import type { NativeListItemAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for one row of a `Timeline`. */
export interface TimelineItemProps extends /* @vue-ignore */ NativeListItemAttributes {
  /** The semantic tone of the node marker. Default `neutral`. */
  readonly tone?: Tone;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { Align, cn, useRootAttrs } from '../../../foundation/styles';
import {
  MarkerToneClass,
  TimelineActionsClass,
  TimelineAvatarConnectorClass,
  TimelineConnectorClass,
  TimelineMarkerClass,
  TimelinePreviewClass,
  TimelineTimestampClass,
} from './Timeline.variants';
import { useTimelineContext } from './TimelineContext';

/** Renders one rail row: the marker or avatar with its connector, then the content column. */
defineOptions({ name: 'TimelineItem', inheritAttrs: false });

const slots = defineSlots<{
  /** The marker glyph; a filled dot without it. */
  icon?(): unknown;
  /** An avatar in place of the marker, which makes the row an activity. */
  avatar?(): unknown;
  /** The row content, such as a title and description, or the activity sentence. */
  default(): unknown;
  /** The time, muted after the content. */
  timestamp?(): unknown;
  /** A boxed preview under the content: a quoted comment, a file name, an image. */
  preview?(): unknown;
  /** The actions under the content. */
  actions?(): unknown;
}>();

const props = withDefaults(defineProps<TimelineItemProps>(), { tone: Tone.Neutral });

const context = useTimelineContext();
const { classes, rest } = useRootAttrs(() => ['relative flex gap-3 last:pb-0', context?.isCompact ? 'pb-4' : 'pb-6']);
const el = useTemplateRef<HTMLLIElement>('el');

const markerClasses = computed(() => cn(TimelineMarkerClass, MarkerToneClass[props.tone]));

const isEnd = computed(() => context?.side === Align.End);

/** Returns the content column's classes; read during render, since slot presence is not reactive. */
function contentClasses(): string {
  return cn('flex-1', slots.avatar ? 'min-w-0 pb-1' : 'pt-0.5', isEnd.value && 'order-first text-end');
}

/* In the template `data-tone` precedes `v-bind="rest"`, so a caller's own one wins. */
defineExpose({ el });
</script>

<template>
  <li ref="el" :data-tone="props.tone" v-bind="rest" :class="classes">
    <div class="relative flex flex-col items-center">
      <template v-if="$slots.avatar">
        <div class="relative z-raised shrink-0"><slot name="avatar" /></div>
        <span aria-hidden="true" data-timeline-connector :class="TimelineAvatarConnectorClass" />
      </template>
      <template v-else>
        <span aria-hidden="true" :class="markerClasses">
          <slot name="icon"><span class="h-1.5 w-1.5 rounded-full bg-current" /></slot>
        </span>
        <span aria-hidden="true" data-timeline-connector :class="TimelineConnectorClass" />
      </template>
    </div>
    <div :class="contentClasses()">
      <div v-if="$slots.avatar || $slots.timestamp" class="text-sm leading-relaxed text-foreground">
        <slot />
        <span v-if="$slots.timestamp" :class="TimelineTimestampClass"><slot name="timestamp" /></span>
      </div>
      <slot v-else />
      <div v-if="$slots.preview" data-timeline-preview :class="TimelinePreviewClass"><slot name="preview" /></div>
      <div v-if="$slots.actions" data-timeline-actions :class="cn(TimelineActionsClass, isEnd && 'justify-end')">
        <slot name="actions" />
      </div>
    </div>
  </li>
</template>
