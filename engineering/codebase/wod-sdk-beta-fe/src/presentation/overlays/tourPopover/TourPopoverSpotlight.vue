<script lang="ts">
import type { TourRect } from './UseTourTarget';

/** Defines props for the spotlight of a tour step. */
export interface TourPopoverSpotlightProps {
  /** The target's box in the viewport. */
  readonly rect: TourRect;

  /** The space left clear around the target (px). */
  readonly padding: number;
}
</script>

<script setup lang="ts">
import { computed } from 'vue';
import { TourPopoverClass } from './TourPopover.variants';

/** Renders the dimmed page around a tour target and the outline on it. */
defineOptions({ name: 'TourPopoverSpotlight' });

const props = defineProps<TourPopoverSpotlightProps>();

const scrimStyles = computed(() => {
  const { rect, padding } = props;
  const top = Math.max(0, rect.top - padding);
  const left = Math.max(0, rect.left - padding);
  const right = Math.min(window.innerWidth, rect.left + rect.width + padding);
  const bottom = Math.min(window.innerHeight, rect.top + rect.height + padding);
  const height = `${Math.max(0, bottom - top)}px`;
  return [
    { inset: '0 0 auto 0', height: `${top}px` },
    { inset: `${bottom}px 0 0 0` },
    { top: `${top}px`, left: '0', width: `${left}px`, height },
    { top: `${top}px`, left: `${right}px`, right: '0', height },
  ];
});

const highlightStyle = computed(() => ({
  top: `${props.rect.top - props.padding}px`,
  left: `${props.rect.left - props.padding}px`,
  width: `${props.rect.width + props.padding * 2}px`,
  height: `${props.rect.height + props.padding * 2}px`,
}));
</script>

<template>
  <div aria-hidden="true">
    <!-- Four panels, so the spotlighted target stays clickable. -->
    <div v-for="(scrimStyle, index) in scrimStyles" :key="index" :class="TourPopoverClass.Scrim" :style="scrimStyle" />
    <div :class="TourPopoverClass.Highlight" :style="highlightStyle" />
  </div>
</template>
