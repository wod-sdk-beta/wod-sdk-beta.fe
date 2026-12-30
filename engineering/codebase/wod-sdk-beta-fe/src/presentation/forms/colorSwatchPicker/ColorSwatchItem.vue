<script lang="ts">
import type { Shape, Size } from '../../../foundation/styles';

/** Defines props for the internal `ColorSwatchItem`. */
export interface ColorSwatchItemProps {
  /** The swatch colour. */
  readonly color: string;

  /** The selected state. */
  readonly isSelected: boolean;

  /** The disabled state. */
  readonly isDisabled: boolean;

  /** The read-only state: the swatch stays focusable, with a default cursor and no hover emphasis. */
  readonly isReadOnly?: boolean;

  /** The swatch size step. */
  readonly size?: Exclude<Size, typeof Size.Xl>;

  /** The swatch outline shape. */
  readonly shape?: Extract<Shape, typeof Shape.Square | typeof Shape.Circle>;
}
</script>

<script setup lang="ts">
import { KeyExtensions } from '../../../foundation/dom';
import { useRovingFocusItem } from '../../../foundation/primitives';
import ColorSwatchPreview from '../../display/colorSwatchPreview/ColorSwatchPreview.vue';

/** Renders one roving-focus swatch stop inside a `ColorSwatchPicker`. Internal — never exported. */
defineOptions({ name: 'ColorSwatchItem' });

const props = defineProps<ColorSwatchItemProps>();

const emit = defineEmits<{
  /** Fires when the swatch is clicked or activated with Enter / Space. */
  select: [color: string];
}>();

/* A live object: `tabindex` follows the group's tab stop, so never destructure it. */
const roving = useRovingFocusItem();

/* Roving navigation runs first and may `preventDefault()` an arrow key. */
function handleKeydown(event: KeyboardEvent): void {
  if (KeyExtensions.isComposing(event)) return;
  roving.onKeydown(event);
  if (event.defaultPrevented || !KeyExtensions.isActivation(event)) return;
  event.preventDefault();
  emit('select', props.color);
}
</script>

<template>
  <ColorSwatchPreview
    :ref="roving.ref"
    :color="color"
    :size="size"
    :shape="shape"
    :is-selected="isSelected"
    :is-disabled="isDisabled"
    :class="isReadOnly && 'cursor-default hover:shadow-none active:shadow-none'"
    :tabindex="roving.tabindex"
    :data-roving-focus-item="roving['data-roving-focus-item']"
    :aria-label="color"
    @click="emit('select', color)"
    @focus="roving.onFocus()"
    @keydown="handleKeydown"
  />
</template>
