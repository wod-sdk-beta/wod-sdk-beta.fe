<script lang="ts">
/** Defines props for the portalled frame around a modal panel. */
export interface OverlayFrameProps {
  /** The open state, which the scroll lock and the backdrop follow. */
  readonly isOpen: boolean;

  /** Draws the backdrop behind the panel. */
  readonly showBackdrop: boolean;

  /** Blurs what is behind the backdrop. Default `false`. */
  readonly isBlurred?: boolean;

  /** The extra classes of the backdrop. */
  readonly backdropClass?: string;
}
</script>

<script setup lang="ts">
import { Portal, ScrollLockProvider } from '../../foundation/primitives';
import BackdropOverlay from './backdropOverlay/BackdropOverlay.vue';

/** Renders a modal panel in a portal over its backdrop, with the page's scroll locked while it is open. */
defineOptions({ name: 'OverlayFrame', inheritAttrs: false });

/** The element that holds the panel. */
defineSlots<{ default(): unknown }>();

const props = withDefaults(defineProps<OverlayFrameProps>(), { isBlurred: false, backdropClass: undefined });
</script>

<template>
  <Portal>
    <ScrollLockProvider :is-enabled="props.isOpen">
      <!-- One stacking context per dialog, so a later one paints and dims over the whole of an earlier one. -->
      <div class="relative z-modal">
        <BackdropOverlay
          v-if="props.showBackdrop"
          is-inline
          :is-open="props.isOpen"
          :is-blurred="props.isBlurred"
          :class="props.backdropClass"
        />
        <slot />
      </div>
    </ScrollLockProvider>
  </Portal>
</template>
