<script lang="ts">
import type { ImageEditCrop, ImageEditRecipe } from '../../../domain/imageEditing';
import { Size } from '../../../foundation/styles';
import { ButtonVariant } from '../../actions/button';

/** Defines props for the crop tool of the image editor. */
export interface ImageEditCropPanelProps {
  readonly src: string;
  readonly alt: string;
  readonly naturalWidth: number;
  readonly naturalHeight: number;

  /** The crop on screen, in the original's pixels. */
  readonly crop: ImageEditCrop;

  /** The locked aspect ratio; absent crops freely. */
  readonly ratio?: number;

  readonly isDisabled: boolean;
}

/** @internal The aspect presets; the free one locks nothing. */
const Ratios = [
  { value: undefined, key: 'free', text: 'Free crop' },
  { value: 1, key: 'square', text: 'Square' },
  { value: 4 / 5, key: 'portrait', text: 'Portrait 4:5' },
  { value: 16 / 9, key: 'landscape', text: 'Landscape 16:9' },
];
</script>

<script setup lang="ts">
import { Button } from '../../actions/button';
import { ImageCropEditor } from '../imageCropEditor';
import { CropExtensions } from '../imageCropEditor/CropExtensions';
import { useImageEditorLabel } from './UseImageEditorLabel';

/** Renders the crop box over the original and the aspect presets. Internal — never exported. */
defineOptions({ name: 'ImageEditCropPanel' });

const props = defineProps<ImageEditCropPanelProps>();

const emit = defineEmits<{
  /** Fires with the part of the recipe a crop changes. */
  change: [patch: Partial<ImageEditRecipe>];

  /** Fires when a preset locks another ratio. */
  'update:ratio': [ratio: number | undefined];
}>();

const label = useImageEditorLabel();

/** A crop sets the output size back to its own. */
function updateCrop(next: ImageEditCrop | null): void {
  emit('change', { crop: next && { ...next }, resize: null });
}

/** Locks a ratio, with the largest centred crop of it. */
function pickRatio(next?: number): void {
  if (props.isDisabled) return;
  emit('update:ratio', next);
  if (next === undefined) return;
  const image = { width: props.naturalWidth, height: props.naturalHeight };
  updateCrop(CropExtensions.rounded(CropExtensions.initial(image, next)));
}

function takeFullImage(): void {
  emit('update:ratio', undefined);
  updateCrop(null);
}
</script>

<template>
  <div class="min-w-0 space-y-2">
    <p class="text-sm font-medium">{{ label('original', 'Original image · crop before rotation') }}</p>
    <ImageCropEditor
      :src="props.src"
      :alt="props.alt"
      :model-value="props.crop"
      :ratio="props.ratio"
      :min-size="1"
      :is-disabled="props.isDisabled"
      @update:model-value="updateCrop"
    />
    <div class="flex flex-wrap gap-2" role="group" :aria-label="label('aspect', 'Crop aspect ratio')">
      <Button
        v-for="preset in Ratios"
        :key="preset.key"
        type="button"
        :variant="ButtonVariant.Outline"
        :size="Size.Sm"
        :aria-pressed="props.ratio === preset.value"
        :is-disabled="props.isDisabled"
        @click="pickRatio(preset.value)"
        >{{ label(preset.key, preset.text) }}</Button
      >
      <Button
        type="button"
        :variant="ButtonVariant.Outline"
        :size="Size.Sm"
        :is-disabled="props.isDisabled"
        @click="takeFullImage"
        >{{ label('full', 'Full image') }}</Button
      >
    </div>
  </div>
</template>
