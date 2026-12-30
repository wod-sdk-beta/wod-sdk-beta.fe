<script lang="ts">
import type { HTMLAttributes } from 'vue';
import { Orientation } from '../../../foundation/styles';

/** Defines props for the toolbar. */
export interface ToolbarProps extends /* @vue-ignore */ HTMLAttributes {
  /** The layout axis — drives both the arrow-key navigation and the flex direction. Default `horizontal`. */
  readonly orientation?: Orientation;
}
</script>

<script setup lang="ts">
import { computed, provide, useTemplateRef, type ComponentPublicInstance } from 'vue';
import { resolveElement } from '../../../foundation/dom';
import { RovingFocusGroup } from '../../../foundation/primitives';
import { useRootAttrs } from '../../../foundation/styles';
import { ToolbarClass } from './Toolbar.variants';
import { ToolbarKey } from './ToolbarContext';

/** Renders a bordered strip of actions that arrow keys walk through as a single tab stop. */
defineOptions({ name: 'Toolbar', inheritAttrs: false });

const props = withDefaults(defineProps<ToolbarProps>(), {
  orientation: Orientation.Horizontal,
});

defineSlots<{
  /** The toolbar items — buttons, links, and separators sharing one roving tab stop. */
  default(): unknown;
}>();

const { classes: rootClass, rest: passthroughAttrs } = useRootAttrs(() => [
  ToolbarClass.Root,
  props.orientation === Orientation.Vertical && ToolbarClass.Vertical,
]);

/* A live getter: `ToolbarSeparator` re-reads it to turn its own axis. */
provide(ToolbarKey, {
  get orientation() {
    return props.orientation;
  },
});

const root = useTemplateRef<ComponentPublicInstance>('root');

/** The rendered element. */
const el = computed<HTMLElement | null>(() => resolveElement(root.value));

defineExpose({ el });
</script>

<template>
  <RovingFocusGroup
    ref="root"
    :orientation="orientation"
    can-loop
    role="toolbar"
    :aria-orientation="orientation"
    :data-orientation="orientation"
    :class="rootClass"
    v-bind="passthroughAttrs"
  >
    <slot />
  </RovingFocusGroup>
</template>
