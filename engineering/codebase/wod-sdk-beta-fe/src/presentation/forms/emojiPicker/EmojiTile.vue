<script lang="ts">
import type { EmojiCatalogEntry } from '../../../domain/emoji';
import type { ControlSize } from '../../../foundation/styles';
import type { EmojiTileShape } from './EmojiPicker.variants';

/** Defines props for one emoji of the grid. */
export interface EmojiTileProps {
  /** The emoji. */
  readonly entry: EmojiCatalogEntry;

  /** Whether this emoji is the current one. */
  readonly isSelected: boolean;

  /** The tile size. */
  readonly size: ControlSize;

  /** The tile's frame. */
  readonly shape: EmojiTileShape;

  /** Whether this tile holds the grid's one tab stop. */
  readonly isActive: boolean;

  /** Disables the tile. */
  readonly isDisabled?: boolean;

  /** Keeps the look of the value but refuses the pick. */
  readonly isReadOnly?: boolean;
}
</script>

<script setup lang="ts">
import { computed, type CSSProperties } from 'vue';
import { ButtonType } from '../../../foundation/dom';
import { EmojiPickerSizes, EmojiTileShape as TileShape, emojiTileVariants } from './EmojiPicker.variants';

/** Renders one emoji as an option of the grid's listbox. */
defineOptions({ name: 'EmojiTile' });

const props = defineProps<EmojiTileProps>();

const emit = defineEmits<{
  /** Fires when the reader picks this emoji. */
  select: [entry: EmojiCatalogEntry];
}>();

const tileClass = computed(() =>
  emojiTileVariants({
    shape: props.shape,
    isSelected: props.isSelected,
    isLocked: Boolean(props.isDisabled || props.isReadOnly),
  }),
);

/* A circle keeps equal sides in the middle of its cell; a rounded tile fills the column. */
const tileStyle = computed<CSSProperties>(() => {
  const { tile, glyph } = EmojiPickerSizes[props.size];
  return {
    height: `${tile}px`,
    width: props.shape === TileShape.Circle ? `${tile}px` : undefined,
    fontSize: `${glyph}px`,
  };
});

function onClick(): void {
  if (!props.isReadOnly) emit('select', props.entry);
}
</script>

<template>
  <button
    :type="ButtonType.Button"
    role="option"
    :title="props.entry.label"
    :aria-label="props.entry.label"
    :aria-selected="props.isSelected"
    :disabled="props.isDisabled"
    :tabindex="props.isActive ? 0 : -1"
    :class="tileClass"
    :style="tileStyle"
    @click="onClick"
  >
    {{ props.entry.glyph }}
  </button>
</template>
