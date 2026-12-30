<script lang="ts">
import { AnnotationTone } from './AnnotationBadge.variants';
import type { NativeButtonAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for an `AnnotationBadge`. */
export interface AnnotationBadgeProps extends /* @vue-ignore */ NativeButtonAttributes {
  /** The number shown in the pin; the `index` slot is the rich override. */
  readonly index?: number | string;

  /** The tone of the highlight and the pin. Default `comment`; `isResolved` takes the resolved one. */
  readonly tone?: Exclude<AnnotationTone, typeof AnnotationTone.Resolved>;

  /** Draws the bare pin, without the underlined content. */
  readonly isPinOnly?: boolean;

  /** Dims the marker and strikes its content through. */
  readonly isResolved?: boolean;

  /** Rings the annotation currently focused or hovered. */
  readonly isActive?: boolean;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { AttributeValue, dataAttr, useHasSlot } from '../../../foundation/dom';
import { cn, FocusRing, useRootAttrs } from '../../../foundation/styles';
import {
  AnnotationHighlightClass,
  AnnotationMarkClass,
  AnnotationPinButtonClass,
  AnnotationPinClass,
  AnnotationPinToneClass,
} from './AnnotationBadge.variants';

/** Renders a focusable annotation marker around content, or a bare numbered pin with `isPinOnly`. */
defineOptions({ name: 'AnnotationBadge', inheritAttrs: false });

defineSlots<{
  /** The annotated content; omit for a standalone pin. */
  default?(): unknown;
  /** The rich override of the pin's text, in place of the `index` prop. */
  index?(): unknown;
}>();

const props = withDefaults(defineProps<AnnotationBadgeProps>(), { tone: AnnotationTone.Comment });

const { classes: callerClass, rest } = useRootAttrs();
const el = useTemplateRef<HTMLButtonElement>('el');
const hasContent = useHasSlot('default');

/** Whether only the pin draws, without an annotated passage. */
const isPin = computed(() => props.isPinOnly || !hasContent.value);

const effectiveTone = computed<AnnotationTone>(() => (props.isResolved ? AnnotationTone.Resolved : props.tone));

const pinClasses = computed(() => cn(AnnotationPinClass, AnnotationPinToneClass[effectiveTone.value]));

const rootClasses = computed(() =>
  isPin.value
    ? cn(AnnotationPinButtonClass, props.isActive && 'ring-ring', FocusRing.Ring, callerClass.value)
    : cn(
        AnnotationMarkClass,
        FocusRing.Ring,
        AnnotationHighlightClass[effectiveTone.value],
        props.isResolved && 'line-through opacity-70',
        props.isActive && 'ring-1 ring-ring',
        callerClass.value,
      ),
);

defineExpose({ el });
</script>

<template>
  <button
    ref="el"
    type="button"
    :data-tone="effectiveTone"
    :data-active="dataAttr(props.isActive)"
    v-bind="rest"
    :class="rootClasses"
  >
    <span v-if="!isPin"><slot /></span>
    <span :aria-hidden="isPin ? undefined : AttributeValue.True" :class="pinClasses"
      ><slot name="index">{{ props.index ?? '' }}</slot></span
    >
  </button>
</template>
