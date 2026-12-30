<script lang="ts">
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the panel of one navigation item; it declares none. */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- the public name of the attributes it takes.
export interface NavigationMenuContentProps extends /* @vue-ignore */ NativeElementAttributes {}

/** @internal The distance between the trigger and its panel, in px. */
const PanelOffset = 6;
</script>

<script setup lang="ts">
import { computed, provide, useTemplateRef, watch, type InjectionKey } from 'vue';
import {
  AnchoredPositioner,
  DismissableLayer,
  Placement,
  Portal,
  Presence,
  RovingFocusKey,
  type RovingFocusContextValue,
} from '../../../foundation/primitives';
import { Padding, PopMotion, Radius, SurfaceVariant, surfaceVariants, useRootAttrs } from '../../../foundation/styles';
import { useNavigationMenuContext, useNavigationMenuItemContext } from './NavigationMenuContext';

/** Renders the panel of one item, anchored to its trigger. */
defineOptions({ name: 'NavigationMenuContent', inheritAttrs: false });

defineProps<NavigationMenuContentProps>();

/** The panel content. */
defineSlots<{ default(): unknown }>();

const nav = useNavigationMenuContext();
const item = useNavigationMenuItemContext();
const layer = useTemplateRef<{ readonly el: HTMLElement | null }>('layer');

// The panel stands outside the strip, so a link in it keeps its own tab stop.
provide(RovingFocusKey as InjectionKey<RovingFocusContextValue | null>, null);

const isOpen = item.open;
const anchor = computed(() => item.triggerEl.value);
const el = computed(() => layer.value?.el ?? null);

const { classes, rest } = useRootAttrs(() => [
  surfaceVariants({ variant: SurfaceVariant.Raised, radius: Radius.Md, padding: Padding.Md }),
  'min-w-[12rem] outline-hidden',
  PopMotion.Own,
]);

/** Returns focus to the trigger when another item takes over, as by hover, while the panel holds it. */
watch(isOpen, (open) => {
  if (!open && nav.activeId.value !== null) returnFocus();
});

/** Hands focus from inside the panel back to the trigger. */
function returnFocus(): void {
  if (el.value?.contains(el.value.ownerDocument.activeElement)) anchor.value?.focus();
}

/** Closes on Escape, handing focus back first. */
function handleEscape(): void {
  if (!isOpen.value) return;
  returnFocus();
  nav.setActiveId(null);
}

/** Closes on a press outside; a press on the trigger is the trigger's own to handle. */
function handleOutsidePointerDown(event: PointerEvent): void {
  if (isOpen.value && !anchor.value?.contains(event.target as Node | null)) nav.setActiveId(null);
}

defineExpose({ el });
</script>

<template>
  <!-- `Presence` clones the panel itself, so its exit animation is the one waited for. -->
  <Portal v-if="isOpen || layer">
    <AnchoredPositioner :anchor="anchor" :placement="Placement.BottomStart" :offset="PanelOffset" class="z-popover">
      <Presence :is-present="isOpen">
        <DismissableLayer
          :id="item.contentId"
          ref="layer"
          role="group"
          :aria-labelledby="item.triggerId"
          :on-escape="handleEscape"
          :on-outside-pointer-down="handleOutsidePointerDown"
          v-bind="rest"
          :class="classes"
        >
          <slot />
        </DismissableLayer>
      </Presence>
    </AnchoredPositioner>
  </Portal>
</template>
