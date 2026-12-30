<script lang="ts">
import type { ImageEditRecipe } from '../../../domain/imageEditing';

/** Defines an image size in pixels. */
interface PixelSize {
  readonly width: number;
  readonly height: number;
}

/** Defines props for the resize tool of the image editor. */
export interface ImageEditResizePanelProps {
  /** The size of the crop after its rotation, whose proportions a resize keeps. */
  readonly sourceSize: PixelSize;

  /** The output size on screen. */
  readonly outputSize: PixelSize;

  /** The longest output side allowed. */
  readonly maxDimension: number;

  /** The most pixels allowed. */
  readonly maxPixels: number;

  readonly isDisabled: boolean;
}
</script>

<script setup lang="ts">
import { shallowRef } from 'vue';
import { useId } from '../../../foundation/identifiers';
import { CheckboxInput } from '../checkboxInput';
import { NumberInput } from '../numberInput';
import { useImageEditorLabel } from './UseImageEditorLabel';

/** Renders the output width and height, proportional unless unlocked. Internal — never exported. */
defineOptions({ name: 'ImageEditResizePanel' });

const props = defineProps<ImageEditResizePanelProps>();

const emit = defineEmits<{
  /** Fires with the part of the recipe a new size changes. */
  change: [patch: Partial<ImageEditRecipe>];
}>();

const label = useImageEditorLabel();
const id = useId('image-editor');
const isProportional = shallowRef(true);

/** Takes a typed side, keeping the proportions when locked, and shrinks the size into the limits. */
function resize(side: keyof PixelSize, value: number | null): void {
  if (props.isDisabled || value === null || !Number.isFinite(value) || value < 1) return;
  let width = side === 'width' ? Math.round(value) : props.outputSize.width;
  let height = side === 'height' ? Math.round(value) : props.outputSize.height;
  const aspect = props.sourceSize.width / props.sourceSize.height;
  if (isProportional.value && Number.isFinite(aspect) && aspect > 0) {
    if (side === 'width') height = Math.max(1, Math.round(width / aspect));
    else width = Math.max(1, Math.round(height * aspect));
  }
  const scale = Math.min(
    1,
    props.maxDimension / width,
    props.maxDimension / height,
    Math.sqrt(props.maxPixels / (width * height)),
  );
  if (!Number.isFinite(scale) || scale <= 0) return;
  emit('change', {
    resize: { width: Math.max(1, Math.floor(width * scale)), height: Math.max(1, Math.floor(height * scale)) },
  });
}
</script>

<template>
  <div class="grid gap-4 sm:grid-cols-2">
    <label class="space-y-1" :for="`${id}-width`"
      ><span>{{ label('width', 'Output width') }}</span
      ><NumberInput
        :id="`${id}-width`"
        :model-value="props.outputSize.width"
        :min="1"
        :max="props.maxDimension"
        :is-disabled="props.isDisabled"
        @update:model-value="resize('width', $event)"
    /></label>
    <label class="space-y-1" :for="`${id}-height`"
      ><span>{{ label('height', 'Output height') }}</span
      ><NumberInput
        :id="`${id}-height`"
        :model-value="props.outputSize.height"
        :min="1"
        :max="props.maxDimension"
        :is-disabled="props.isDisabled"
        @update:model-value="resize('height', $event)"
    /></label>
  </div>
  <label class="flex items-center gap-2"
    ><CheckboxInput v-model="isProportional" :is-disabled="props.isDisabled" />{{
      label('proportional', 'Keep proportions')
    }}</label
  >
</template>
