<script lang="ts">
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines whether a `BackdropOverlay` takes the pointer. */
export const BackdropOverlayPointerEvents = {
  /** Refers to a backdrop that takes the clicks on it. */
  Auto: 'auto',
  /** Refers to a backdrop that lets clicks through. */
  None: 'none',
} as const;

export type BackdropOverlayPointerEvents =
  (typeof BackdropOverlayPointerEvents)[keyof typeof BackdropOverlayPointerEvents];

/** Defines props for the backdrop behind an overlay. */
export interface BackdropOverlayProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The open state; closing plays the fade before the backdrop unmounts. Default `true`. */
  readonly isOpen?: boolean;

  /** Blurs what is behind the backdrop. Default `false`. */
  readonly isBlurred?: boolean;

  /** Whether the backdrop takes the pointer or lets clicks through. Default `auto`. */
  readonly pointerEvents?: BackdropOverlayPointerEvents;

  /** Renders in place instead of in a portal. Default `false`. */
  readonly isInline?: boolean;
}
</script>

<script setup lang="ts">
import { computed, normalizeStyle, useAttrs } from 'vue';
import { Portal, Presence } from '../../../foundation/primitives';
import { SurfaceBlur, useRootAttrs } from '../../../foundation/styles';

/** Renders a shade over the whole window, behind an overlay. */
defineOptions({ name: 'BackdropOverlay', inheritAttrs: false });

/** The backdrop content; normally empty. */
defineSlots<{ default?(): unknown }>();

const props = withDefaults(defineProps<BackdropOverlayProps>(), {
  isOpen: true,
  isBlurred: false,
  pointerEvents: BackdropOverlayPointerEvents.Auto,
  isInline: false,
});

const attrs = useAttrs();
const { classes, rest } = useRootAttrs(
  () => [
    'ui-backdrop-overlay fixed inset-0 z-overlay bg-shade-50',
    'motion-safe:data-[state=open]:animate-(--animate-fade-in)',
    'motion-safe:data-[state=closed]:animate-(--animate-fade-out)',
    props.isBlurred && ['ui-backdrop-overlay-blurred', SurfaceBlur.Sm],
  ],
  ['style'],
);

/** The pointer behaviour under the caller's own style, which wins. */
const style = computed(() => normalizeStyle([{ pointerEvents: props.pointerEvents }, attrs.style]));
</script>

<template>
  <Portal v-if="!props.isInline">
    <Presence :is-present="props.isOpen">
      <div v-bind="rest" :style="style" :class="classes"><slot /></div>
    </Presence>
  </Portal>

  <Presence v-else :is-present="props.isOpen">
    <div v-bind="rest" :style="style" :class="classes"><slot /></div>
  </Presence>
</template>
