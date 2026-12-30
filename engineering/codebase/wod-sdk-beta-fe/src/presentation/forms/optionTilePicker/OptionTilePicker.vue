<script lang="ts">
import { AriaAttribute } from '../../../foundation/dom';
import { Shape, Size, Tone, type ColorTone } from '../../../foundation/styles';
import type { ToggleInputProps } from '../toggleInput';

/** @internal The attributes this component supplies itself: `label` is the accessible name. */
const OwnedAttributes = [AriaAttribute.Label] as const;

/** @internal An attribute name from {@link OwnedAttributes}. */
type OwnedAttribute = (typeof OwnedAttributes)[number];

/** Defines props for a single-select preset tile. */
export interface OptionTilePickerProps extends /* @vue-ignore */ Omit<
  ToggleInputProps,
  'modelValue' | 'defaultValue' | 'onUpdate:modelValue' | 'children' | OwnedAttribute | 'title' | 'variant' | 'shape'
> {
  /** Whether this tile is the chosen one. */
  readonly isSelected: boolean;

  /** The tile's accessible name and native tooltip, since the tile is icon-only. */
  readonly label: string;

  /* Declared again so the SFC compiler, which skips the heritage, can give them defaults. */

  /** The semantic tone palette. Default `primary`. */
  readonly tone?: ColorTone;

  /** The tile size. Default `sm`. */
  readonly size?: Size;

  /** Disables the tile. Default the surrounding field's. */
  readonly isDisabled?: boolean;

  /** Keeps the choice and refuses changes. Default the surrounding field's. */
  readonly isReadOnly?: boolean;
}
</script>

<script setup lang="ts">
import { useRootAttrs } from '../../../foundation/styles';
import { ButtonVariant } from '../../actions/button';
import ToggleInput from '../toggleInput/ToggleInput.vue';
import { claimFieldWiring } from '../UseFieldWiring';
import { optionTileVariants } from './OptionTilePicker.variants';

/* `inheritAttrs: false` so `class` merges here and everything else reaches the `ToggleInput` by hand. */
/** Renders one square, icon-only tile of a single-select preset grid, washed with tone while chosen. */
defineOptions({ name: 'OptionTilePicker', inheritAttrs: false });

/* The field's id belongs to the grid as a whole, not to each tile. */
claimFieldWiring();

const props = withDefaults(defineProps<OptionTilePickerProps>(), {
  size: Size.Sm,
  tone: Tone.Primary,
  isDisabled: undefined,
  isReadOnly: undefined,
});

const emit = defineEmits<{
  /** Fires when the reader chooses this tile; pressing the chosen one does nothing. */
  select: [];
}>();

defineSlots<{
  /** The tile's glyph: an icon, a letter or a swatch. `label` names it. */
  default(): unknown;
}>();

const { classes: rootClass, rest: passthroughAttrs } = useRootAttrs(() => optionTileVariants(), OwnedAttributes);
</script>

<template>
  <ToggleInput
    :shape="Shape.Square"
    :variant="ButtonVariant.Outline"
    :tone="props.tone"
    :size="props.size"
    :is-disabled="props.isDisabled"
    :is-read-only="props.isReadOnly"
    :model-value="props.isSelected"
    :aria-label="props.label"
    :title="props.label"
    :class="rootClass"
    v-bind="passthroughAttrs"
    @update:model-value="(next: boolean) => next && emit('select')"
  >
    <slot />
  </ToggleInput>
</template>
