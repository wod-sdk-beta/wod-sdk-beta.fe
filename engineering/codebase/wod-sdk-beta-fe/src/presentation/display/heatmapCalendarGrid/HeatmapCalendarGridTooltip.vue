<script lang="ts">
import type { ShallowRef } from 'vue';
import type { HeatmapCalendarGridHint } from './HeatmapCalendarGridTypes';

/** Defines props for the grid's shared tooltip. */
export interface HeatmapCalendarGridTooltipProps {
  /** Holds the hint; the grid passes it unread, so a new hint redraws this component alone. */
  readonly source: { readonly hint: ShallowRef<HeatmapCalendarGridHint | null> };
}
</script>

<script setup lang="ts">
import { computed } from 'vue';
import { AnchoredPositioner, Placement, Portal } from '../../../foundation/primitives';
import { HeatmapCalendarGridClass } from './HeatmapCalendarGrid.variants';

/** Renders the one tooltip of the grid's days, in the top layer, above the day and inside the viewport. */
defineOptions({ name: 'HeatmapCalendarGridTooltip' });

const props = defineProps<HeatmapCalendarGridTooltipProps>();

const hint = computed(() => props.source.hint.value);
</script>

<template>
  <Portal v-if="hint">
    <AnchoredPositioner
      :anchor="hint.anchor"
      :placement="Placement.Top"
      :offset="6"
      class="pointer-events-none z-tooltip"
    >
      <div role="tooltip" :class="HeatmapCalendarGridClass.Tooltip">{{ hint.label }}</div>
    </AnchoredPositioner>
  </Portal>
</template>
