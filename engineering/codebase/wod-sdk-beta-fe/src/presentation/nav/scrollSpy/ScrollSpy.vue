<script lang="ts">
/** Defines props for the scroll spy: the plain-value form of `UseScrollSpyOptions`, plus the sections. */
export interface ScrollSpyProps {
  /** The sections' element ids, in document order. */
  readonly ids: ReadonlyArray<string>;

  /** The margins around the observed area. Default `0px 0px -60% 0px`, the top 40% of it. */
  readonly rootMargin?: string;

  /** The visible share of a section that counts as in view. Default `0`. */
  readonly threshold?: number | ReadonlyArray<number>;

  /** The scrolling element observed within. Default the viewport. */
  readonly root?: Element | Document | null;
}
</script>

<script setup lang="ts">
import { watch } from 'vue';
import { useScrollSpy } from './UseScrollSpy';

/** Renders its slot with the id of the topmost section in view; it draws nothing itself. */
defineOptions({ name: 'ScrollSpy' });

defineSlots<{
  /** The content that follows the reader's place; `activeId` is `null` while no section is in view. */
  default?(props: { activeId: string | null }): unknown;
}>();

const props = defineProps<ScrollSpyProps>();

const emit = defineEmits<{
  /** Fires when another section becomes the topmost in view, and once on mount. */
  'active-change': [id: string | null];
}>();

const activeId = useScrollSpy(() => props.ids, {
  rootMargin: () => props.rootMargin,
  threshold: () => props.threshold,
  root: () => props.root,
});

watch(activeId, (id) => emit('active-change', id), { immediate: true, flush: 'post' });
</script>

<template>
  <slot :active-id="activeId" />
</template>
