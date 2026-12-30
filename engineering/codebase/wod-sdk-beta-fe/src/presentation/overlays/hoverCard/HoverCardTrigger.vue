<script lang="ts">
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the element that opens a `HoverCard`. */
export interface HoverCardTriggerProps extends /* @vue-ignore */ NativeElementAttributes {
  /** Merges onto the single slot child instead of rendering a `<span>`. Default `true`. */
  readonly asChild?: boolean;
}
</script>

<script setup lang="ts">
import { useTemplateRef, type ComponentPublicInstance } from 'vue';
import { PointerKind } from '../../../foundation/dom';
import { Primitive } from '../../../foundation/primitives';
import { HoverChannel, isHoldingFocus } from '../UseHoverIntent';
import { useOverlayTrigger } from '../UseOverlayTrigger';
import { useHoverCardContext } from './HoverCard.vue';

/** Renders the element that opens the enclosing `HoverCard` on hover or focus, and anchors it. */
defineOptions({ name: 'HoverCardTrigger', inheritAttrs: false });

/** The trigger element. */
defineSlots<{ default(): unknown }>();

const props = withDefaults(defineProps<HoverCardTriggerProps>(), { asChild: true });

const context = useHoverCardContext();
const inner = useTemplateRef<ComponentPublicInstance>('inner');
const el = useOverlayTrigger(context, inner);

/** The kind of pointer last seen on the trigger. */
let lastPointer: string | undefined;

/** Holds or releases the card for a mouse or a pen; a touch has no hover that would end it. */
function setPointer(event: PointerEvent, isOver: boolean): void {
  lastPointer = event.pointerType;
  if (event.pointerType !== PointerKind.Touch) context.setHover(HoverChannel.Pointer, isOver);
}

/** Holds the card while the trigger has the keyboard's focus. */
function handleFocus(event: FocusEvent): void {
  if (isHoldingFocus(event, lastPointer)) context.setHover(HoverChannel.Focus, true);
}

defineExpose({ el });
</script>

<template>
  <!-- Own handlers follow `v-bind`, so the caller's run first. -->
  <Primitive
    ref="inner"
    as="span"
    :as-child="props.asChild"
    v-bind="$attrs"
    @pointerenter="setPointer($event, true)"
    @pointerleave="setPointer($event, false)"
    @focus="handleFocus"
    @blur="context.setHover(HoverChannel.Focus, false)"
  >
    <slot />
  </Primitive>
</template>
