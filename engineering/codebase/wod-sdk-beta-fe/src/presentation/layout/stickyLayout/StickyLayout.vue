<script lang="ts">
import { Side } from '../../../foundation/styles';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the sticky region. */
export interface StickyLayoutProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The edge the region pins to. Default `top`. */
  readonly side?: Extract<Side, typeof Side.Top | typeof Side.Bottom>;

  /** The gap between the pinned region and the edge, in px. Default 0. */
  readonly offset?: number;

  /** The scroll container the region sticks within, for stuck detection. Default the viewport. */
  readonly root?: HTMLElement | null;
}
</script>

<script setup lang="ts">
import { computed, shallowRef, useTemplateRef, watch } from 'vue';
import { dataAttr } from '../../../foundation/dom';
import { useIntersectionObserver } from '../../../foundation/observers';
import { useRootAttrs } from '../../../foundation/styles';

/** Renders a region that pins to the top or bottom of its scroll area and reports whether it is pinned. */
defineOptions({ name: 'StickyLayout', inheritAttrs: false });

defineSlots<{
  /** The pinned content; receives whether it is pinned right now. */
  default(props: { isStuck: boolean }): unknown;
}>();

const props = withDefaults(defineProps<StickyLayoutProps>(), {
  side: Side.Top,
  offset: 0,
  root: null,
});

const emit = defineEmits<{
  /** Fires when the region pins or unpins. */
  'stuck-change': [isStuck: boolean];
}>();

const { classes, rest } = useRootAttrs(() => 'sticky z-sticky');
const region = useTemplateRef<HTMLDivElement>('region');
const sentinel = useTemplateRef<HTMLDivElement>('sentinel');

/** Whether the region is pinned; false until the client first observes it. */
const isStuck = shallowRef(false);

/** The pin offset, never negative. */
const offsetPx = computed(() => (Number.isFinite(props.offset) ? Math.max(0, props.offset) : 0));

/** The inline position that pins the region. */
const positionStyle = computed(() => ({ [props.side]: `${offsetPx.value}px` }));

/** The observation box: the root shrunk by the offset on the pinned edge, so the sentinel leaves it on pin. */
const observerOptions = computed(() => ({
  root: props.root ?? null,
  rootMargin: props.side === Side.Top ? `-${offsetPx.value + 1}px 0px 0px 0px` : `0px 0px -${offsetPx.value + 1}px 0px`,
  threshold: [0, 1],
}));

/** Emits `stuck-change` when the pinned state flips. */
watch(isStuck, (next) => emit('stuck-change', next));

useIntersectionObserver(() => [sentinel.value], handleIntersection, observerOptions);

/** Pins when the sentinel beside the region has passed the pinned edge, not when it is still ahead of it. */
function handleIntersection(entry: IntersectionObserverEntry): void {
  const bounds = entry.rootBounds;
  if (entry.isIntersecting || !bounds) {
    isStuck.value = false;
    return;
  }
  isStuck.value =
    props.side === Side.Top
      ? entry.boundingClientRect.bottom <= bounds.top
      : entry.boundingClientRect.top >= bounds.bottom;
}

defineExpose({ el: region });
</script>

<template>
  <!-- The sentinel takes no space and leaves the observation box as the region reaches the pinned edge. -->
  <div
    v-if="side === Side.Top"
    ref="sentinel"
    aria-hidden="true"
    class="pointer-events-none invisible -mb-px h-px w-full"
  />
  <div
    ref="region"
    v-bind="rest"
    :class="classes"
    :style="positionStyle"
    :data-side="side"
    :data-stuck="dataAttr(isStuck)"
  >
    <slot :is-stuck="isStuck" />
  </div>
  <div
    v-if="side === Side.Bottom"
    ref="sentinel"
    aria-hidden="true"
    class="pointer-events-none invisible -mt-px h-px w-full"
  />
</template>
