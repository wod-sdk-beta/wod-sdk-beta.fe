<script lang="ts">
import type { HTMLAttributes } from 'vue';

/** Defines the props of `AnchoredPositioner`. */
export interface AnchoredPositionerProps extends /* @vue-ignore */ HTMLAttributes {
  /** The element the floating layer should be anchored to. */
  readonly anchor: HTMLElement | null;

  /** Where the layer sits against the anchor. Default `bottom`. */
  readonly placement?: Placement;

  /** The distance between anchor and floating element in px. Default 8. */
  readonly offset?: number;

  /** The open flag — renders the floating element only when open. */
  readonly isOpen?: boolean;
}
</script>

<script setup lang="ts">
import {
  autoUpdate,
  flip,
  offset as offsetMiddleware,
  shift,
  size as sizeMiddleware,
  useFloating,
} from '@floating-ui/vue';
import { computed, useAttrs, useTemplateRef, type CSSProperties, type VNode } from 'vue';
import { SlotOutlet } from '../slot/SlotOutlet';
import { Placement } from './Placement';

/** Floats the slot against an anchor with flip and shift, exposing `--anchor-width` and `--anchor-height`. */
defineOptions({ name: 'AnchoredPositioner', inheritAttrs: false });

const props = withDefaults(defineProps<AnchoredPositionerProps>(), {
  placement: Placement.Bottom,
  offset: 8,
  isOpen: true,
});

const slots = defineSlots<{
  /** The floating content positioned against the anchor. */
  default(): Array<VNode>;
}>();

const attrs = useAttrs();
const floating = useTemplateRef<HTMLDivElement>('floating');
/** A `computed` satisfies Floating UI's `Readonly<Ref<…>>` reference parameter. */
const reference = computed(() => props.anchor);

/** Also places the layer once the motion around the anchor ends: Floating UI misses an anchor that slid into sight. */
const followAnchor: typeof autoUpdate = (anchorElement, floatingElement, update) => {
  for (let node = props.anchor; node; node = node.parentElement)
    node.getAnimations?.().forEach((motion) => motion.finished.then(update, () => {}));
  return autoUpdate(anchorElement, floatingElement, update);
};

const { floatingStyles } = useFloating(reference, floating, {
  open: () => props.isOpen,
  placement: () => props.placement,
  middleware: computed(() => [
    offsetMiddleware(props.offset),
    flip(),
    shift({ padding: 8 }),
    sizeMiddleware({
      apply({ rects, elements }) {
        elements.floating.style.setProperty('--anchor-width', `${rects.reference.width}px`);
        elements.floating.style.setProperty('--anchor-height', `${rects.reference.height}px`);
      },
    }),
  ]),
  whileElementsMounted: followAnchor,
});

const rest = computed(() => {
  const { style: _style, ...others } = attrs;
  return others;
});

/** The caller's inline style lands last, so it wins over the computed position. */
const styles = computed(() => [floatingStyles.value, attrs.style as CSSProperties | undefined]);

defineExpose({ el: floating });
</script>

<template>
  <div v-if="props.isOpen" ref="floating" v-bind="rest" :style="styles">
    <SlotOutlet :outlet="slots.default" />
  </div>
</template>
