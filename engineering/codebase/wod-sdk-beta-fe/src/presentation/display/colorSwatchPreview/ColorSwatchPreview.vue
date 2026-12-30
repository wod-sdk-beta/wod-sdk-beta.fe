<script lang="ts">
import type { Shape, Size } from '../../../foundation/styles';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for a `ColorSwatchPreview`; native attributes fall through to the rendered element. */
export interface ColorSwatchPreviewProps extends /* @vue-ignore */ NativeElementAttributes {
  /** Any CSS color string. Default `#000000`. */
  readonly color?: string;
  /** The swatch size step. Default `md`. */
  readonly size?: Exclude<Size, typeof Size.Xl>;
  /** The swatch outline shape. Default `square`. */
  readonly shape?: Extract<Shape, typeof Shape.Square | typeof Shape.Circle>;
  /** Draws the selection ring; the button form also reports it as pressed. */
  readonly isSelected?: boolean;
  /** Dims the swatch and disables the button form. */
  readonly isDisabled?: boolean;
}
</script>

<script setup lang="ts">
import { computed, useAttrs, useTemplateRef, type StyleValue } from 'vue';
import { DomEvent, useHasListener } from '../../../foundation/dom';
import { VisuallyHidden } from '../../../foundation/primitives';
import { useRootAttrs } from '../../../foundation/styles';
import { colorSwatchVariants } from './ColorSwatchPreview.variants';

/** Renders a color pill over a checkerboard: a `<button>` when given a click listener, else a `<div>`. */
defineOptions({ name: 'ColorSwatchPreview', inheritAttrs: false });

const props = withDefaults(defineProps<ColorSwatchPreviewProps>(), {
  color: '#000000',
  // An absent boolean prop would cast to `false` and pin the recipe's explicit-false branch.
  isSelected: undefined,
  isDisabled: undefined,
});

const attrs = useAttrs();

// `click` stays undeclared: a parent that chains its own click onto the swatch passes an array of handlers.
const isInteractive = useHasListener(DomEvent.Click);

// `style` is owned, so the color's inset shadow is layered after the caller's declarations.
const { classes, rest } = useRootAttrs(
  () =>
    colorSwatchVariants({
      size: props.size,
      shape: props.shape,
      isInteractive: isInteractive.value,
      isSelected: props.isSelected,
      isDisabled: props.isDisabled,
    }),
  ['style'],
);

/** The caller's style, then the color as an inset shadow over the checkerboard of a partial-alpha color. */
const rootStyle = computed<StyleValue>(() => [
  attrs.style as StyleValue,
  { boxShadow: `inset 0 0 0 100px ${props.color}` },
]);

const root = useTemplateRef<HTMLElement>('root');

defineExpose({ el: root });
</script>

<template>
  <button
    v-if="isInteractive"
    ref="root"
    type="button"
    :disabled="props.isDisabled"
    :aria-pressed="props.isSelected"
    :class="classes"
    :style="rootStyle"
    v-bind="rest"
  >
    <!-- Names the button until an `aria-label` or a label element does. -->
    <VisuallyHidden>{{ attrs.title || props.color }}</VisuallyHidden>
  </button>
  <div v-else ref="root" :class="classes" :style="rootStyle" v-bind="rest" />
</template>
