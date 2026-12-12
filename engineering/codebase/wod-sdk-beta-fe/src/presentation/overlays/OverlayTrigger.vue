<script lang="ts">
import type { OverlayContext } from './UseOverlayRoot';

/** The prop surface of `OverlayTrigger`. */
export interface OverlayTriggerProps {
  /** The enclosing overlay's context: its open state and the element slot the trigger fills. */
  readonly context: OverlayContext;

  /** Toggle the overlay on click instead of only opening it. Default `false`. */
  readonly canToggle?: boolean;

  /** Merge onto the single slot child instead of rendering a `<button>`. Default `false`. */
  readonly asChild?: boolean;
}
</script>

<script setup lang="ts">
import { resolveElement } from '../../foundation/dom';
import { computed, useAttrs, useTemplateRef, watch, type ComponentPublicInstance } from 'vue';
import { Primitive } from '../../foundation/primitives';
import { OverlayExtensions } from './OverlayExtensions';

/** Opens or toggles the enclosing overlay; the one body behind the Modal, Drawer and Popover triggers. */
defineOptions({ name: 'OverlayTrigger', inheritAttrs: false });

/** The trigger content. */
defineSlots<{ default(): unknown }>();

const props = withDefaults(defineProps<OverlayTriggerProps>(), { canToggle: false, asChild: false });

const attrs = useAttrs();
const inner = useTemplateRef<ComponentPublicInstance>('inner');

/* The context is one stable object per overlay; a setup const writes its refs without mutating a prop. */
const context = props.context;
const isOpen = computed(() => context.open.value);

/* A post-flush watch seeds the trigger element once the child is mounted. */
watch(
  inner,
  (instance) => {
    context.triggerEl.value = OverlayExtensions.toHtmlElement(instance?.$el);
  },
  { immediate: true, flush: 'post' },
);

/**
 * `@click` is declared after `v-bind="attrs"`, so Vue chains the caller's own handler first and this one second,
 * which is what makes the `defaultPrevented` opt-out work.
 */
function handleClick(event: MouseEvent): void {
  if (event.defaultPrevented) return;
  context.setOpen(props.canToggle ? !context.open.value : true);
}

/** `Primitive` renders the real element, so its `$el` is this component's root. */
const el = computed(() => resolveElement(inner.value));

defineExpose({ el });
</script>

<template>
  <Primitive
    ref="inner"
    as="button"
    :as-child="props.asChild"
    type="button"
    aria-haspopup="dialog"
    :aria-expanded="isOpen"
    :data-state="isOpen ? 'open' : 'closed'"
    v-bind="attrs"
    @click="handleClick"
  >
    <slot />
  </Primitive>
</template>
