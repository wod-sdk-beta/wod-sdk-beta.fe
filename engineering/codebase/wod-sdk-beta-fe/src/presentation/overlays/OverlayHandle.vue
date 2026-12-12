<script lang="ts">
/** Represents the prop surface of `OverlayHandle`. */
export interface OverlayHandleProps {
  /**
   * Whether the handle steps between rests: a focusable separator that speaks its height. Otherwise it is drawn for
   * the pointer only and hidden from assistive tech.
   */
  readonly isAdjustable?: boolean;
  /** The rest the panel sits at, from 0. */
  readonly index?: number;
  /** How many rests the panel has. */
  readonly count?: number;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { useLocale } from '../../foundation/i18n';

/** Renders the grab handle at the top of a bottom-docked panel; `useSheetDrag` binds the drag, the host the keys. */
defineOptions({ name: 'OverlayHandle' });

const props = withDefaults(defineProps<OverlayHandleProps>(), { isAdjustable: false, index: 0, count: 1 });

const locale = useLocale();
const el = useTemplateRef<HTMLDivElement>('el');

/** The handle's spoken position, so the rest it moves between is announced, not just an index. */
const valueText = computed(() =>
  locale.t('Sheet.snapPosition', { index: props.index + 1, count: props.count }, 'Height {index} of {count}'),
);

defineExpose({ el });
</script>

<template>
  <div
    ref="el"
    data-sheet-handle
    :role="props.isAdjustable ? 'separator' : undefined"
    :aria-orientation="props.isAdjustable ? 'horizontal' : undefined"
    :aria-valuenow="props.isAdjustable ? props.index : undefined"
    :aria-valuemin="props.isAdjustable ? 0 : undefined"
    :aria-valuemax="props.isAdjustable ? props.count - 1 : undefined"
    :aria-valuetext="props.isAdjustable ? valueText : undefined"
    :aria-label="props.isAdjustable ? locale.t('Sheet.resize', undefined, 'Resize sheet') : undefined"
    :aria-hidden="props.isAdjustable ? undefined : 'true'"
    :tabindex="props.isAdjustable ? 0 : undefined"
    class="flex h-7 w-full shrink-0 cursor-grab touch-none items-center justify-center active:cursor-grabbing"
    :class="
      props.isAdjustable &&
      'focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring'
    "
  >
    <span aria-hidden="true" class="h-1 w-10 rounded-full bg-border-strong forced-colors:bg-[CanvasText]" />
  </div>
</template>
