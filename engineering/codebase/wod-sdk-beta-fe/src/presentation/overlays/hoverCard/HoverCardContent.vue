<script lang="ts">
/** Defines props for the panel of a `HoverCard`; it declares none. */
export type HoverCardContentProps = Record<string, never>;
</script>

<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { AnchoredPositioner, Portal, Presence } from '../../../foundation/primitives';
import { PopMotion, useRootAttrs } from '../../../foundation/styles';
import { HoverChannel } from '../UseHoverIntent';
import { useHoverCardContext } from './HoverCard.vue';
import { HoverCardContentClass } from './HoverCardContent.variants';

/** Renders the card against its trigger; it stays open while the pointer is over it. */
defineOptions({ name: 'HoverCardContent', inheritAttrs: false });

/** The card content. */
defineSlots<{ default(): unknown }>();

const { open, triggerEl, placement, offset, setHover } = useHoverCardContext();
const { classes, rest } = useRootAttrs(() => [HoverCardContentClass.Panel, PopMotion.Own]);
const el = useTemplateRef<HTMLDivElement>('el');

defineExpose({ el });
</script>

<template>
  <!-- `Presence` clones the panel itself, so its exit animation is the one waited for. -->
  <Portal v-if="open || el">
    <AnchoredPositioner :anchor="triggerEl" :placement="placement" :offset="offset" class="z-popover">
      <Presence :is-present="open">
        <div
          ref="el"
          v-bind="rest"
          :class="classes"
          @pointerenter="setHover(HoverChannel.Panel, true)"
          @pointerleave="setHover(HoverChannel.Panel, false)"
        >
          <slot />
        </div>
      </Presence>
    </AnchoredPositioner>
  </Portal>
</template>
