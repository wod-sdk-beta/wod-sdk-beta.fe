<script lang="ts">
import { HtmlElement } from '../../../foundation/dom';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for a `TiltLayout`. */
export interface TiltLayoutProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The rotation in degrees at the edges. Default 12. */
  readonly maxAngle?: number;

  /** The perspective depth in px. Default 800. */
  readonly perspective?: number;

  /** Whether a highlight follows the pointer. Default `false`. */
  readonly hasGlare?: boolean;

  /** The scale applied while tilted. Default 1. */
  readonly scale?: number;

  /** The rendered tag. Default `div`. */
  readonly as?: HtmlElement;
}

/** @internal Where the box leans and the glare sits. */
interface TiltLayoutState {
  readonly rotateX: number;
  readonly rotateY: number;
  readonly glareX: number;
  readonly glareY: number;
  readonly isActive: boolean;
}

/** @internal The flat box. */
const RestingTilt: TiltLayoutState = { rotateX: 0, rotateY: 0, glareX: 50, glareY: 50, isActive: false };
</script>

<script setup lang="ts">
import { computed, normalizeStyle, shallowRef, useAttrs, useTemplateRef } from 'vue';
import { useReducedMotion } from '../../../foundation/device';
import { useRootAttrs } from '../../../foundation/styles';

/** Renders content that tilts in 3D toward the pointer; it stays flat under reduced motion. */
defineOptions({ name: 'TiltLayout', inheritAttrs: false });

defineSlots<{
  /** The tilted content. */
  default(): unknown;
}>();

const props = withDefaults(defineProps<TiltLayoutProps>(), {
  maxAngle: 12,
  perspective: 800,
  hasGlare: false,
  scale: 1,
  as: HtmlElement.Div,
});

const attrs = useAttrs();
const { classes, rest } = useRootAttrs(() => 'relative', ['style']);
const el = useTemplateRef<HTMLElement>('el');
const reducedMotion = useReducedMotion();

const tilt = shallowRef<TiltLayoutState>(RestingTilt);

/* A caller's `onPointerMove` stays in `rest`, and Vue runs it before this one. */
function handleMove(e: PointerEvent): void {
  if (reducedMotion.value) return;
  const node = el.value;
  if (!node) return;
  const rect = node.getBoundingClientRect();
  const x = (e.clientX - rect.left) / rect.width;
  const y = (e.clientY - rect.top) / rect.height;
  tilt.value = {
    rotateX: (0.5 - y) * 2 * props.maxAngle,
    rotateY: (x - 0.5) * 2 * props.maxAngle,
    glareX: x * 100,
    glareY: y * 100,
    isActive: true,
  };
}

function handleLeave(): void {
  tilt.value = RestingTilt;
}

/** The tilt, then the caller's `style`, which wins. */
const styles = computed(() =>
  normalizeStyle([
    {
      perspective: `${props.perspective}px`,
      transform:
        tilt.value.isActive && !reducedMotion.value
          ? `rotateX(${tilt.value.rotateX}deg) rotateY(${tilt.value.rotateY}deg) scale(${props.scale})`
          : 'rotateX(0) rotateY(0) scale(1)',
      transition: tilt.value.isActive ? 'transform 80ms ease-out' : 'transform 220ms ease-out',
      transformStyle: 'preserve-3d',
    },
    attrs.style,
  ]),
);

const showGlare = computed(() => props.hasGlare && !reducedMotion.value && tilt.value.isActive);

const glareStyle = computed(() => ({
  background: `radial-gradient(circle at ${tilt.value.glareX}% ${tilt.value.glareY}%, color-mix(in srgb, var(--frost-color, #fff) 35%, transparent) 0%, transparent 50%)`,
}));

defineExpose({ el });
</script>

<template>
  <component
    :is="props.as"
    ref="el"
    v-bind="rest"
    :class="classes"
    :style="styles"
    @pointermove="handleMove"
    @pointerleave="handleLeave"
  >
    <slot />
    <span
      v-if="showGlare"
      aria-hidden="true"
      class="pointer-events-none absolute inset-0 rounded-[inherit] mix-blend-overlay"
      :style="glareStyle"
    />
  </component>
</template>
