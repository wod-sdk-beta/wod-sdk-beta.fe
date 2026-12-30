<script lang="ts">
import type { HTMLAttributes } from 'vue';

/** Defines props for a panel that Escape or an outside press dismisses. */
export interface DismissableLayerProps extends /* @vue-ignore */ HTMLAttributes {
  /** Fires when Escape is pressed and this is the topmost layer. */
  readonly onEscape?: (event: KeyboardEvent) => void;

  /** Fires when a pointerdown lands outside this layer and everything opened from it. */
  readonly onOutsidePointerDown?: (event: PointerEvent) => void;

  /** Whether Escape reaches `onEscape`; off, it still stops at this layer. Default true. */
  readonly canDismissOnEscape?: boolean;

  /** Whether an outside press reaches its handler; off, it still stops at this layer. Default true. */
  readonly canDismissOnOutsideClick?: boolean;
}
</script>

<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { useDismissableLayer } from './UseDismissableLayer';

/** Renders the root element of a dismissable layer. */
defineOptions({ name: 'DismissableLayer' });

const props = withDefaults(defineProps<DismissableLayerProps>(), {
  onEscape: undefined,
  onOutsidePointerDown: undefined,
  canDismissOnEscape: true,
  canDismissOnOutsideClick: true,
});

defineSlots<{ default(): unknown }>();

const el = useTemplateRef<HTMLDivElement>('el');

useDismissableLayer({
  node: el,
  onEscape: (event) => {
    if (props.canDismissOnEscape) props.onEscape?.(event);
  },
  onOutsidePointerDown: (event) => {
    if (props.canDismissOnOutsideClick) props.onOutsidePointerDown?.(event);
  },
});

defineExpose({ el });
</script>

<template>
  <div ref="el"><slot /></div>
</template>
